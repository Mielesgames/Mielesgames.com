// Music and sounds that a visitor made, for the games on /spel. Everything is made by the browser itself: there are no sound
// files, so a song is only a few numbers in the .mggame. The window to make them is in spel-muziek.js.
//
//   music   { id, name, kind: 'music', loud, tempo, bars, scale, root, layers: { beep: [[step, pitch, length], …], … }, mix: { beep: 80, … } }
//           mix: how loud an instrument is, 100 is normal. Only those that are not normal
//           16 steps in a bar. pitch: 60 is the middle C, and one more is the next key of a piano. For drums: the row in DRUMS
//   effect  { id, name, kind: 'effect', loud, shape, from, to, long, wobble, hop }
//
//   Muziek.wake()                      // after a click: before that a browser does not allow sound
//   const one = Muziek.play(song, { loop: true });  one.stop();  one.update(song);  one.step()
//   Muziek.hold(true)                  // everything waits, until hold(false)
//   Muziek.compose()                 // a new song, or compose('spooky') for one of the MOODS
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
  const LOUDEST = 200;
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
    const mix = Object.keys(LAYERS).map((layer) => [layer, Math.round(number(one.mix?.[layer], 0, LOUDEST, 100))]).filter(([, loud]) => loud !== 100);
    if (mix.length) song.mix = Object.fromEntries(mix);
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
  // Every instrument has a volume of its own. only: you hear just that one
  const levelOf = (song, layer, only = null) => (only && only !== layer ? 0 : ((song.mix?.[layer] ?? 100) / 100) ** 1.5);
  function channels(c, out, song) {
    return Object.fromEntries(Object.keys(LAYERS).map((layer) => {
      const gain = c.createGain();
      gain.gain.value = levelOf(song, layer);
      gain.connect(out);
      return [layer, gain];
    }));
  }

  function play(song, { loop = false } = {}) {
    if (!ctx) return null;
    const isEffect = song.kind === 'effect';
    if (isEffect && [...players].filter((one) => one.id === song.id).length > 5) return null; // twenty coins at once
    const out = ctx.createGain();
    out.gain.value = volume(song);
    out.connect(master);
    const mixer = isEffect ? null : channels(ctx, out, song);
    let only = null;
    const level = () => { for (const layer in mixer) mixer[layer].gain.setTargetAtTime(levelOf(song, layer, only), ctx.currentTime, 0.015); };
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
      solo(layer) { only = layer; level(); },
      update(to) { song = to; all = steps(to); out.gain.value = volume(to); level(); if (next >= all.length) next = 0; },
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
        for (const [layer, pitch, long] of all[next]) note(ctx, mixer[layer], layer, pitch, at, long * stepTime(song) * 0.95);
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
    out.gain.value = volume(song) * levelOf(song, layer);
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
    const mixer = channels(offline, out, song);
    if (song.kind === 'effect') effect(offline, out, song, 0);
    else steps(song).forEach((notes, i) => { for (const [layer, pitch, long] of notes) note(offline, mixer[layer], layer, pitch, i * stepTime(song), long * stepTime(song) * 0.95); });
    return offline.startRendering();
  }

  // ---------- a surprise ----------
  // A new song every time, that still fits together: chords, a bass and an accompaniment made of those chords, drums, and a
  // melody of a small idea that comes back. A mood says what can be chosen. Everything in it is a number of a step (16 in a
  // bar) or a degree: 0 is the note the song is about, 2 and 4 make a chord with it.
  const BASSES = { // [step, degree above the chord, octaves up, length]
    pulse: [[0, 0, 0, 5], [6, 0, 0, 2], [8, 0, 0, 5], [14, 4, 0, 2]],
    long: [[0, 0, 0, 7], [8, 4, 0, 7]],
    eighths: [0, 2, 4, 6, 8, 10, 12, 14].map((at) => [at, 0, 0, 2]),
    octaves: [0, 2, 4, 6, 8, 10, 12, 14].map((at, i) => [at, 0, i % 2, 1]),
    off: [2, 6, 10, 14].map((at) => [at, 0, 0, 2]),
    walk: [[0, 0, 0, 3], [4, 2, 0, 3], [8, 4, 0, 3], [12, 5, 0, 3]],
    gallop: [0, 4, 8, 12].flatMap((at) => [[at, 0, 0, 2], [at + 2, 0, 0, 1], [at + 3, 0, 0, 1]]),
    funk: [[0, 0, 0, 2], [3, 0, 1, 1], [6, 0, 0, 2], [10, 4, 0, 1], [11, 6, 0, 1], [14, 0, 1, 1]],
    bounce: [[0, 0, 0, 2], [4, 4, 0, 2], [8, 0, 0, 2], [12, 4, 0, 2]],
  };
  const [KICK, SNARE, CLAP, HAT, OPEN, LOW_TOM, HIGH_TOM, CRASH] = DRUMS.keys();
  const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
  const GROOVES = {
    pop: { [KICK]: [0, 8], [SNARE]: [4, 12], [HAT]: [2, 6, 10, 14] },
    rock: { [KICK]: [0, 6, 8], [SNARE]: [4, 12], [HAT]: EIGHTHS },
    four: { [KICK]: [0, 4, 8, 12], [CLAP]: [4, 12], [OPEN]: [2, 6, 10, 14] },
    half: { [KICK]: [0, 6], [SNARE]: [8], [HAT]: [0, 4, 8, 12] },
    march: { [KICK]: [0, 8], [SNARE]: [4, 6, 7, 12, 14], [HAT]: [0, 4, 8, 12] },
    funk: { [KICK]: [0, 3, 10], [SNARE]: [4, 12], [HAT]: [...EIGHTHS, 7, 15] },
    tribal: { [KICK]: [0, 8], [LOW_TOM]: [3, 6, 11], [HIGH_TOM]: [4, 14], [HAT]: [2, 10] },
    fast: { [KICK]: [0, 2, 8, 10], [SNARE]: [4, 12], [HAT]: EIGHTHS },
    soft: { [KICK]: [0], [HAT]: [4, 8, 12] },
    none: {},
  };
  const FILLS = [
    [[12, SNARE], [13, SNARE], [14, HIGH_TOM], [15, LOW_TOM]], [[13, HIGH_TOM], [14, HIGH_TOM], [15, LOW_TOM]], [[14, SNARE], [15, SNARE]], [[10, HIGH_TOM], [12, HIGH_TOM], [14, LOW_TOM]], [[14, OPEN]],
  ];
  const BACKINGS = { // [step, which notes of the chord, length]
    slow: [[0, [0], 4], [4, [2], 4], [8, [4], 4], [12, [2], 4]],
    up: [[0, [0], 2], [2, [2], 2], [4, [4], 2], [6, [7], 2], [8, [4], 2], [10, [2], 2], [12, [4], 2], [14, [2], 2]],
    skip: [[0, [0], 2], [3, [2], 2], [6, [4], 2], [8, [0], 2], [11, [2], 2], [14, [4], 2]],
    stabs: [[4, [0, 2, 4], 1], [12, [0, 2, 4], 1]],
    off: [2, 6, 10, 14].map((at) => [at, [0, 2, 4], 1]),
    pad: [[0, [0, 2, 4], 15]],
    echo: [[2, [4], 2], [6, [2], 2], [10, [4], 2], [14, [0], 2]],
    none: [],
  };
  const MAJOR = [[0, 4, 5, 3], [0, 3, 4, 3], [0, 5, 3, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 3, 4], [3, 4, 0, 5]];
  const MINOR = [[0, 5, 2, 6], [0, 0, 5, 4], [0, 5, 6, 4], [0, 3, 0, 4], [0, 6, 5, 6], [0, 2, 6, 5], [0, 3, 5, 4]];
  // busy: how many notes. off: how often between the beats. dark: the chord on 4 wants to go home more
  const MOODS = {
    happy: { name: ['Vrolijk', 'Happy'], scale: 'major', tempo: [115, 150], chords: MAJOR, leads: ['beep', 'flute', 'bell'], basses: ['pulse', 'bounce', 'octaves', 'walk'], grooves: ['pop', 'rock', 'four'], backings: ['slow', 'up', 'skip', 'stabs', 'off'], busy: 0.6, off: 0.35 },
    adventure: { name: ['Avontuur', 'Adventure'], scale: 'major', tempo: [108, 138], chords: MAJOR, leads: ['string', 'beep', 'flute'], basses: ['gallop', 'eighths', 'walk', 'pulse'], grooves: ['march', 'rock', 'tribal'], backings: ['slow', 'up', 'pad', 'stabs'], busy: 0.45, off: 0.2 },
    calm: { name: ['Rustig', 'Calm'], scale: 'major', tempo: [66, 92], chords: MAJOR, leads: ['flute', 'bell', 'string'], basses: ['long', 'long', 'pulse', 'walk'], grooves: ['none', 'none', 'soft'], backings: ['slow', 'echo', 'pad'], busy: 0.3, off: 0.1 },
    funky: { name: ['Swingend', 'Funky'], scale: 'minor', tempo: [92, 116], chords: MINOR, leads: ['beep', 'string', 'bell'], basses: ['funk', 'octaves', 'pulse'], grooves: ['funk', 'funk', 'pop'], backings: ['off', 'stabs', 'skip', 'none'], busy: 0.5, off: 0.6 },
    party: { name: ['Feest', 'Party'], scale: 'minor', tempo: [120, 134], chords: MINOR, leads: ['beep', 'string'], basses: ['off', 'octaves', 'eighths'], grooves: ['four'], backings: ['off', 'up', 'skip', 'pad'], busy: 0.6, off: 0.45 },
    tense: { name: ['Spannend', 'Tense'], scale: 'minor', tempo: [98, 132], chords: MINOR, leads: ['string', 'beep', 'flute'], basses: ['eighths', 'pulse', 'gallop'], grooves: ['half', 'tribal', 'rock'], backings: ['none', 'up', 'echo', 'pad'], busy: 0.45, off: 0.3, dark: true },
    spooky: { name: ['Spookachtig', 'Spooky'], scale: 'minor', tempo: [68, 96], chords: MINOR, leads: ['bell', 'flute'], basses: ['long', 'bounce'], grooves: ['none', 'soft', 'half'], backings: ['echo', 'slow', 'skip', 'none'], busy: 0.35, off: 0.3, dark: true },
    boss: { name: ['Eindbaas', 'Final boss'], scale: 'minor', tempo: [142, 172], chords: MINOR, leads: ['string', 'beep'], basses: ['gallop', 'eighths', 'octaves'], grooves: ['fast', 'rock'], backings: ['up', 'stabs', 'none', 'pad'], busy: 0.6, off: 0.35, dark: true },
  };
  function compose(mood = null, random = Math.random) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    mood ||= pick(Object.keys(MOODS));
    const { scale, tempo, chords, leads, basses, grooves, backings, busy, off, dark } = MOODS[mood];
    const root = Math.floor(random() * 8);
    const layers = Object.fromEntries(Object.keys(LAYERS).map((key) => [key, []]));
    const used = new Set();
    const add = (layer, step, pitch, long) => { // the same note twice is only louder
      const key = [layer, step, pitch].join();
      if (!used.has(key)) layers[layer].push([step, pitch, long]);
      used.add(key);
    };
    const { notes } = SCALES[scale];
    const mod = (degree) => ((degree % 7) + 7) % 7;
    const pitch = (degree, octave, chord) => 12 * (octave + Math.floor(degree / 7)) + root + notes[mod(degree)] + (dark && chord === 4 && mod(degree) === 6 ? 1 : 0);
    const fits = (one) => { while (one > HIGH) one -= 12; while (one < LOW) one += 12; return one; };

    // The parts: one of 4 bars, or two, and then the second one sounds different
    const lead = pick(leads);
    const others = ['bell', 'flute', 'beep', 'string'].filter((one) => one !== lead);
    const backing = pick(backings);
    const makePart = () => ({ chords: pick(chords), bass: pick(basses), groove: pick(grooves), backing: pick(backings), lead, by: pick(others), form: pick(['AABA', 'ABAB', 'ABAC', 'AABC']), ideas: {} });
    const parts = [{ ...makePart(), backing }];
    if (random() < 0.45) parts.push(random() < 0.5 ? { ...makePart(), lead: pick(leads) } : { ...parts[0], chords: pick(chords), form: pick(['AABA', 'ABAC']), ideas: {}, backing: pick(backings) });

    // An idea for the melody: when there is a note, and how far it goes up or down from the last one
    function idea() {
      const beats = [];
      for (let at = 0; at < BAR; at += 2) {
        const chance = at === 0 ? 0.88 : at % 8 === 0 ? 0.75 : at % 4 === 0 ? busy + 0.2 : busy * (0.4 + off);
        if (random() < chance) beats.push(at);
        else if (random() < off * 0.15) beats.push(at + 1);
      }
      if (beats.length < 2) beats.splice(0, beats.length, 0, 6, 8);
      let before = 0;
      const moves = beats.map(() => {
        const move = Math.abs(before) > 2 ? -Math.sign(before) : pick([-1, -1, 1, 1, 1, -2, 2, 0, 3, -3, 4]); // after a big jump a step back
        before = move;
        return move;
      });
      return { beats, moves, from: pick([0, 2, 4, 4, 7]), hold: random() < 0.5 };
    }
    const nearest = (degree, chord) => [0, -1, 1].map((by) => degree + by).find((one) => [0, 2, 4].includes(mod(one - chord))) ?? degree;

    parts.forEach((part, number) => {
      const start = number * 4 * BAR;
      part.chords.forEach((chord, bar) => {
        const from = start + bar * BAR;
        const isLast = bar === 3;
        for (const [at, up, octave, long] of BASSES[part.bass]) add('bass', from + at, fits(pitch(chord + up, 4, chord) + 12 * octave), long);
        for (const [at, which, long] of BACKINGS[part.backing]) for (const up of which) add(part.by, from + at, fits(pitch(chord + up, 5, chord) - (part.backing === 'pad' ? 12 : 0)), long);

        const { beats, moves, from: first, hold } = (part.ideas[part.form[bar]] ||= idea());
        let degree = (chord > 4 ? chord - 7 : chord) + first;
        beats.forEach((at, i) => {
          if (i) degree += moves[i];
          if (degree > 10) degree -= 3;
          if (degree < -2) degree += 3;
          if (at % 4 === 0) degree = nearest(degree, chord); // on the beat a note of the chord
          const isEnd = isLast && i === beats.length - 1;
          if (isEnd) degree = chord === 0 ? (degree > 3 ? 7 : 0) : nearest(degree, chord); // it comes to rest, and can begin again
          const room = (beats[i + 1] ?? BAR) - at;
          add(part.lead, from + at, fits(pitch(degree, 5, chord)), Math.max(1, Math.min(room, isEnd ? 8 : hold ? 6 : 3)));
        });

        const fill = isLast && part.groove !== 'none' ? pick(FILLS) : [];
        const until = fill.length ? fill[0][0] : BAR;
        for (const [row, list] of Object.entries(GROOVES[part.groove])) for (const at of list) if (at < until || (Number(row) === KICK && at < 12)) add('drums', from + at, Number(row), 1);
        for (const [at, row] of fill) add('drums', from + at, row, 1);
        if (!bar && part.groove !== 'none' && part.groove !== 'soft' && (number || parts.length > 1)) add('drums', from, CRASH, 1); // here the other part begins
      });
    });
    return { kind: 'music', loud: 60, tempo: Math.round(tempo[0] + random() * (tempo[1] - tempo[0])), bars: parts.length * 4, scale, root, layers, mood };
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

  return { LAYERS, DRUMS, SCALES, SHAPES, EFFECT, EFFECTS, MOODS, BAR, BARS, LOW, HIGH, MAX, LOUDEST, clean, cleanSong, wake, hold, mute, play, stopAll, taste, render, compose, invent };
})();
