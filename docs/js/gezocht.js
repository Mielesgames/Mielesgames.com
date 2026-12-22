// A wanted poster of an avatar, for the button "Wanted" on /avatar. Needs js/avatar.js.
//
//   const canvas = await Gezocht.draw(avatar, 'nl');   // or 'en'
//
// The reward (in cookies) and the crime follow from the avatar, so the same avatar always gets the same poster.

(function () {
  const WIDTH = 800;
  const HEIGHT = 1130;
  const INK = '#3b2413';
  const PHOTO = { x: 80, y: 220, width: 640, height: 520 };

  // [Dutch, English]
  const CRIMES = [
    ['Pushte op vrijdagmiddag naar main', 'Pushed to main on a Friday afternoon'],
    ['Zei "bij mij werkt het" en liep weg', 'Said "works on my machine" and walked away'],
    ['Accepteerde alle cookies, en at ze op', 'Accepted all cookies, and ate them'],
    ['Liep een arcade in zonder muntjes', 'Walked into an arcade without any coins'],
    ['Klikte op de knop "Niet klikken"', 'Clicked the button "Do not click"'],
    ['Sloot vim af. Niemand weet hoe', 'Closed vim. Nobody knows how'],
    ['Keek nog één aflevering. Het werden er twaalf', 'Watched one more episode. It became twelve'],
    ['Sloeg de tutorial over, en vroeg toen hoe het moest', 'Skipped the tutorial, then asked how it works'],
  ];
  const CHICKEN = ['Ontsnapt uit de schuur. Kakelt verdacht', 'Escaped from the barn. Clucks suspiciously'];

  // FNV-1a: a number that is always the same for the same text
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }

  function facts(input) {
    const avatar = Avatar.clean(input);
    const number = hash(JSON.stringify([avatar.name, avatar.skin, avatar.parts]));
    return {
      avatar,
      reward: (10 + (number % 4990)) * 100000, // 1 million to 500 million
      crime: avatar.parts.head.item === 'Kip' ? CHICKEN : CRIMES[(number >>> 13) % CRIMES.length],
    };
  }

  async function draw(input, language = 'en') {
    const { avatar, reward, crime } = facts(input);
    const isDutch = language === 'nl';
    const [parts] = await Promise.all([
      Avatar.layers(avatar),
      // A canvas does not wait for a font by itself. Without the font it is drawn in monospace
      document.fonts.load('600 40px "Pixelify Sans"').catch(() => {}),
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');

    // Old paper, with stains that are always in the same place
    ctx.fillStyle = '#e3c48d';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = random() < 0.5 ? '#c9a46626' : '#f6deb033';
      const size = 8 * Math.ceil(random() * 5);
      ctx.fillRect(Math.floor((random() * WIDTH) / 8) * 8, Math.floor((random() * HEIGHT) / 8) * 8, size, size);
    }
    // Dark, bitten edges
    for (let i = 0; i < 520; i++) {
      const isSide = random() < 0.6;
      const depth = 8 * Math.floor(random() ** 3 * 6);
      const along = Math.floor((random() * (isSide ? HEIGHT : WIDTH)) / 8) * 8;
      const far = random() < 0.5;
      ctx.fillStyle = '#7a4f2540';
      if (isSide) ctx.fillRect(far ? WIDTH - depth - 8 : 0, along, depth + 8, 16);
      else ctx.fillRect(along, far ? HEIGHT - depth - 8 : 0, 16, depth + 8);
    }

    // One line in the middle, smaller when it is too long
    const write = (text, y, size, width = 660) => {
      do ctx.font = `600 ${size}px "Pixelify Sans", monospace`;
      while (ctx.measureText(text).width > width && --size > 12);
      ctx.fillText(text, WIDTH / 2, y);
    };
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    write(isDutch ? 'GEZOCHT' : 'WANTED', 125, 170);

    // The photo: head and shoulders
    ctx.fillRect(PHOTO.x - 10, PHOTO.y - 10, PHOTO.width + 20, PHOTO.height + 20);
    ctx.save();
    ctx.beginPath();
    ctx.rect(PHOTO.x, PHOTO.y, PHOTO.width, PHOTO.height);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, PHOTO.y, 0, PHOTO.y + PHOTO.height);
    sky.addColorStop(0, '#8fb9b5');
    sky.addColorStop(1, '#e9dcae');
    ctx.fillStyle = sky;
    ctx.fillRect(PHOTO.x, PHOTO.y, PHOTO.width, PHOTO.height);
    const zoom = 3.8;
    ctx.translate(PHOTO.x + PHOTO.width / 2 - (Avatar.WIDTH / 2) * zoom, PHOTO.y - 2 * zoom);
    ctx.scale(zoom, zoom);
    Avatar.paint(ctx, parts, { head: -4 });
    ctx.restore();

    ctx.fillStyle = INK;
    write(isDutch ? 'LEVEND, EN GRAAG ONGEDEERD' : 'ALIVE, AND UNHARMED PLEASE', 786, 38);
    write((avatar.name || (isDutch ? 'Naamloos' : 'Nameless')).toUpperCase(), 862, 96);
    write(`${reward.toLocaleString(isDutch ? 'nl-NL' : 'en-GB')} ${isDutch ? 'KOEKJES' : 'COOKIES'}`, 956, 64);
    write(crime[isDutch ? 0 : 1], 1026, 28);
    ctx.globalAlpha = 0.7;
    write('mielesgames.nl/avatar', 1078, 24);
    ctx.globalAlpha = 1;
    return canvas;
  }

  window.Gezocht = { draw, facts };
})();
