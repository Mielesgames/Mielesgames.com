// Holidays. js/eggs.js loads this file on the days in its list DAYS, with css/feest.css.
// Every holiday has a function here under its id. Most of the looks are in the css, under html.feest-<id>.
// Try one on any day, in the console of the browser: mieles.feest('kerst')

(function () {
  const { both, t, read, write, toast, unlock, preview, holidays } = window.Eggs;
  const root = document.documentElement;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = new Date();
  const path = (window.Adres?.path() ?? location.pathname).replace(/\.html$/, '').replace(/\/(index)?$/, '') || '/';

  // A message once per visit, not on every page
  function once(id, icon, title, text) {
    try {
      if (sessionStorage.getItem(`feest-${id}`) && !preview) return;
      sessionStorage.setItem(`feest-${id}`, '1');
    } catch {
      // Private mode: then you see it on every page
    }
    toast(icon, both(title), both(text));
  }

  // A button in the corner that opens a window
  function extraWindow(icon, label, html) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'feest-button';
    button.innerHTML = `<span aria-hidden="true">${icon}</span> ${both(label)}`;
    const win = document.createElement('div');
    win.className = 'window feest-window';
    win.id = 'feest-window';
    win.popover = 'auto';
    win.innerHTML = `<div class="window-title"><h2>${both(label)}</h2><button class="window-close" type="button">${both(['Sluiten', 'Close'])}</button></div>${html}`;
    win.querySelector('.window-close').addEventListener('click', () => win.hidePopover());
    button.addEventListener('click', () => win.showPopover());
    document.body.append(button, win);
  }

  // A canvas over the whole page that you can click through. draw(ctx, width, height, dt, time)
  function overlay(draw) {
    if (isCalm) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'feest-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    resize();
    addEventListener('resize', resize);
    let last = performance.now();
    requestAnimationFrame(function frame(time) {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(ctx, canvas.width, canvas.height, dt, time / 1000);
      requestAnimationFrame(frame);
    });
  }

  // ---------- sound for Gear Fifth: a drum, only after a click ----------
  let audio;
  function drum(pitch, delay = 0, volume = 0.5) {
    try {
      audio = audio || new AudioContext();
      const at = audio.currentTime + delay;
      const wave = audio.createOscillator();
      const gain = audio.createGain();
      wave.frequency.setValueAtTime(pitch, at);
      wave.frequency.exponentialRampToValueAtTime(pitch * 0.45, at + 0.16);
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
      wave.connect(gain).connect(audio.destination);
      wave.start(at);
      wave.stop(at + 0.26);
    } catch {
      // No sound, no problem
    }
  }

  // Changes every text on the page with change(text, language), and gives a button to turn it off and on.
  // onHuman runs when somebody goes back to the normal language
  function otherLanguage(change, name, onHuman) {
    const changed = [];
    const translate = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.nodeValue.trim() && !node.parentElement.closest('script, style, code, .feest-human, .eggs-toasts, .language-choice') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (changed.some(([n]) => n === node)) continue;
        changed.push([node, node.nodeValue]);
        const language = node.parentElement.closest('[lang]').lang === 'nl' ? 'nl' : 'en';
        node.nodeValue = change(node.nodeValue, language);
      }
    };
    translate();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'feest-button feest-human';
    let human = false;
    const label = () => { button.innerHTML = both(human ? name : ['🧍 Mensentaal', '🧍 Human language']); };
    label();
    button.addEventListener('click', () => {
      human = !human;
      if (human) for (const [node, text] of changed.splice(0)) node.nodeValue = text;
      else translate();
      label();
      if (human) onHuman?.();
    });
    document.body.append(button);
  }

  const PARTY = {
    kerst() {
      once('kerst', '🎄', ['Fijne kerst!', 'Merry Christmas!'], ['De arcade is versierd. De kalkoen heeft vrij, de kip ook.', 'The arcade is decorated. The turkey has the day off, and so does the chicken.']);
      const sans = document.querySelector('.sans');
      if (sans) {
        const hat = document.createElement('img');
        hat.className = 'feest-hat';
        hat.alt = '';
        sans.append(hat);
      }
      const flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), size: 2 + Math.floor(Math.random() * 3) * 2, sway: Math.random() * 6 }));
      overlay((ctx, w, h, dt, time) => {
        ctx.fillStyle = '#ffffffcc';
        for (const f of flakes) {
          f.y += (dt * (24 + f.size * 9)) / h;
          if (f.y > 1) {
            f.y = -0.02;
            f.x = Math.random();
          }
          const x = f.x * w + Math.sin(time * 0.8 + f.sway) * 18;
          ctx.fillRect(Math.round(x), Math.round(f.y * h), f.size, f.size);
        }
      });
    },

    oudennieuw() {
      const isNewYear = now.getMonth() === 0;
      const year = isNewYear ? now.getFullYear() - 1 : now.getFullYear();
      once('oudennieuw', '🎆', isNewYear ? [`Gelukkig ${now.getFullYear()}!`, `Happy ${now.getFullYear()}!`] : ['Bijna zover!', 'Almost there!'],
        isNewYear ? ['Alle cookies van vorig jaar zijn verlopen.', 'All cookies of last year have expired.'] : ['Straks telt het jaartal er eentje bij op. Altijd spannend voor software.', 'Soon the year goes up by one. Always exciting for software.']);

      // What you played this year, counted by js/eggs.js in this browser
      const played = Object.values(read('gespeeld', {})[year] || {}).sort((a, b) => b.times - a.times);
      const total = played.reduce((sum, game) => sum + game.times, 0);
      const clean = (text) => String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      extraWindow('📊', [`Jouw ${year}`, `Your ${year}`], total
        ? `<ol class="feest-played">${played.slice(0, 8).map((game) => `<li><b>${clean(game.name)}</b> ${game.times}×</li>`).join('')}</ol>
           <p>${both([`Je startte ${total} keer een spel. In die tijd had je ook kunnen stofzuigen.`, `You started a game ${total} times. You could have vacuumed instead.`])}</p>`
        : `<p>${both(['Je hebt dit jaar hier geen enkel spel gestart. Wat heb je dan gedaan? Werken?', 'You did not start a single game here this year. What did you do? Work?'])}</p>`);

      const rockets = [];
      let next = 0.5;
      const colors = ['#c4cd26', '#ff9966', '#ffffff', '#ff5e8a', '#6fd0ff', '#e0a020'];
      overlay((ctx, w, h, dt) => {
        next -= dt;
        if (next < 0) {
          next = 0.9 + Math.random() * 1.6;
          rockets.push({ x: w * (0.1 + Math.random() * 0.8), y: h, up: h * (0.12 + Math.random() * 0.3), color: colors[Math.floor(Math.random() * colors.length)], sparks: null });
        }
        for (const r of rockets) {
          if (!r.sparks) {
            r.y -= h * 0.75 * dt;
            ctx.fillStyle = '#ffe9b0';
            ctx.fillRect(r.x - 2, r.y, 4, 12);
            if (r.y < r.up) r.sparks = Array.from({ length: 36 }, (_, i) => ({ x: r.x, y: r.y, a: (i / 36) * Math.PI * 2, v: 60 + (i % 3) * 45, life: 1.3 }));
          } else {
            for (const s of r.sparks) {
              s.life -= dt;
              s.v *= 1 - dt * 1.1;
              s.x += Math.cos(s.a) * s.v * dt;
              s.y += Math.sin(s.a) * s.v * dt + 26 * dt;
              ctx.globalAlpha = Math.max(0, Math.min(1, s.life));
              ctx.fillStyle = r.color;
              ctx.fillRect(Math.round(s.x / 4) * 4, Math.round(s.y / 4) * 4, 4, 4);
            }
            ctx.globalAlpha = 1;
          }
        }
        for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].sparks?.[0].life < 0) rockets.splice(i, 1);
      });
    },

    // The whole site in chicken language
    aprilfools() {
      const cluck = (word, i) => {
        const letters = word.length;
        let out = letters < 3 ? 'to' : ['tok', 'pok', 'bok', 'kok'][i % 4];
        if (letters > 5) out += ['', 'o'][i % 2] + 'k'.repeat(Math.min(3, letters - 5));
        if (letters > 9) out += ['tok', 'taak'][i % 2];
        if (word === word.toUpperCase() && letters > 1) return out.toUpperCase();
        return word[0] === word[0].toUpperCase() && /\p{L}/u.test(word[0]) ? out[0].toUpperCase() + out.slice(1) : out;
      };
      let i = 0;
      otherLanguage((text) => text.replace(/\p{L}+/gu, (word) => cluck(word, i++)), ['🐔 Kippentaal', '🐔 Chicken language'],
        () => toast('🐔', both(['1 april!', 'April Fools!']), both(['De kip had even de beheerdersrechten.', 'The chicken had admin rights for a moment.'])));
    },

    // Talk Like a Pirate Day
    piraat() {
      once('piraat', '🏴‍☠️', ['Ahoi!', 'Ahoy!'], ['Het is Praat als een piraat-dag. De hele site doet mee.', 'It is Talk Like a Pirate Day. The whole site joins in.']);
      const WORDS = {
        nl: { home: 'dek', games: 'schatten', game: 'schat', spel: 'schat', avatar: 'maat', avatars: 'maten', speel: 'val aan', ja: 'aye', nee: 'overboord ermee', hallo: 'ahoi', hoi: 'ahoi', site: 'schuit', website: 'schuit', pagina: 'kaart', computer: 'kompas', browser: 'verrekijker', jij: 'gij', je: 'gij', jouw: 'uw', prestaties: 'buit', arcade: 'haven', werk: 'plundertocht', bug: 'zeemonster', video: 'verhaal', 'video\'s': 'verhalen', maatje: 'maat', taal: 'zeemanstaal' },
        en: { home: 'deck', games: 'treasures', game: 'treasure', avatar: 'matey', avatars: 'mateys', play: 'attack', yes: 'aye', no: 'nay', hello: 'ahoy', hey: 'ahoy', hi: 'ahoy', you: 'ye', your: 'yer', my: 'me', is: 'be', are: 'be', the: 'th\'', site: 'ship', website: 'ship', page: 'map', computer: 'compass', browser: 'spyglass', achievements: 'booty', arcade: 'harbour', work: 'plunderin\'', bug: 'sea monster', video: 'tale', videos: 'tales', language: 'sailor talk' },
      };
      let sentences = 0;
      otherLanguage((text, language) => text
        .replace(/^(\s*)(Over mij|Over|About me|About)(\s*)$/, language === 'nl' ? '$1Logboek$3' : '$1Captain’s log$3')
        .replace(/\p{L}+(?:'\p{L}+)*/gu, (word) => {
          const other = Object.hasOwn(WORDS[language], word.toLowerCase()) ? WORDS[language][word.toLowerCase()] : word;
          return word[0] === word[0].toLowerCase() ? other : other[0].toUpperCase() + other.slice(1);
        })
        // Every second sentence ends the way it should
        .replace(/(\p{L})([.!])(?=\s|$)/gu, (all, letter, end) => (sentences++ % 2 ? all : `${letter}, arrr${end}`)), ['🏴‍☠️ Piratentaal', '🏴‍☠️ Pirate language']);
    },
    // Seven eggs, on seven pages
    pasen() {
      const PLACES = {
        '/': '.sign', '/games': '.arcade', '/avatar': '.stage', '/about': '.panel h1', '/prestaties': '.achievements-count', '/418': '.teapot h2',
      };
      const page = document.querySelector('.not-found') ? '404' : path;
      const place = document.querySelector(page === '404' ? '.not-found h1' : PLACES[page]);
      once('pasen', '🐣', ['Vrolijk Pasen!', 'Happy Easter!'], ['Er liggen 7 eieren op de site. Eén ligt op een pagina die niet bestaat.', 'There are 7 eggs on the site. One is on a page that does not exist.']);
      if (!place) return;
      const year = now.getFullYear();
      const saved = read('paaseieren', {});
      const found = new Set(preview ? [] : saved[year] || []);
      if (found.has(page)) return;
      const egg = document.createElement('button');
      egg.type = 'button';
      egg.className = 'feest-egg';
      egg.style.setProperty('--hue', `${[...'0/gaps4'].reduce((sum, c, i) => sum + (page.includes(c) ? i * 53 : 0), 20)}deg`);
      egg.setAttribute('aria-label', t(['Paasei', 'Easter egg']));
      place.append(egg);
      egg.addEventListener('click', (event) => {
        event.preventDefault();
        egg.remove();
        found.add(page);
        if (!preview) write('paaseieren', { [year]: [...found] });
        toast('🥚', both([`Ei ${found.size} van 7`, `Egg ${found.size} of 7`]), both(found.size === 7 ? ['Allemaal! De kip wil ze wel terug.', 'All of them! The chicken wants them back, though.'] : ['Mooi. De rest ligt op andere pagina\'s.', 'Nice. The others are on other pages.']));
        if (found.size === 7) unlock('eieren');
      });
    },

    koningsdag() {
      once('koningsdag', '🧡', ['Fijne Koningsdag!', 'Happy King\'s Day!'], ['De kroon in het logo is er het hele jaar al klaar voor.', 'The crown in the logo has been ready for this all year.']);
      const bunting = document.createElement('div');
      bunting.className = 'feest-bunting';
      document.querySelector('.header')?.after(bunting);
    },

    sinterklaas() {
      let name = '';
      try {
        name = JSON.parse(localStorage.getItem('avatar'))?.name || '';
      } catch {
        // No avatar
      }
      const who = name.replace(/[&<>]/g, '') || t(['bezoeker', 'visitor']);
      const nl = `Beste ${who},\n\nDe Sint zat te denken en te turen naar zijn scherm,\nwant jij bent op deze site, en dat doet zijn hart erm…\n…warm. Hij zocht het rijmwoord op, het duurde bijna een uur,\nen toen liep ook zijn stoomboot vast. Dat zit in de natuur.\n\nJe speelt hier vast een spelletje in plaats van dat je werkt.\nGeen zorgen hoor, dat heeft de Sint natuurlijk nooit gemerkt.\nHij heeft voor jou geen chocola, geen marsepein, geen speld:\nalleen dit hele fijne vers. Dat scheelt een hoop aan geld.`;
      const en = `Dear ${who},\n\nSaint Nicholas sat at his desk and looked at you online.\nHe wrote a poem, all by hand, it took him until nine.\nYou play a game instead of work, but do not be alarmed:\nhe did not tell a single soul. No manager was harmed.\n\nHe brought no chocolate for you, no present, big or small,\njust this amazing piece of art. It cost him none at all.`;
      const clean = (text) => text.replace(/</g, '&lt;').replace(/\n/g, '<br>');
      extraWindow('🥕', ['Er zit iets in je schoen', 'There is something in your shoe'], `<p class="feest-poem"><span lang="nl">${clean(nl)}<br><br>Sint</span><span lang="en">${clean(en)}<br><br>Saint Nicholas</span></p>`);
    },

    programmeur() {
      once('programmeur', '👾', ['Dag 0x100', 'Day 0x100'], ['De 256e dag van het jaar: de Dag van de Programmeur. Je mag vandaag één bug laten zitten.', 'The 256th day of the year: Programmer Day. You may leave one bug today.']);
      for (const name of document.querySelectorAll('.header-name')) {
        for (const node of name.childNodes) if (node.nodeType === 3 && node.nodeValue.trim()) node.nodeValue = '<Mielesgames />';
      }
    },

    // The four days a form first aired in the One Piece anime. No art from the show, only the feeling
    gear2() {
      once('gear2', '♨️', ['Gear Second', 'Gear Second'], ['Op deze dag in 2006 voor het eerst in de anime. De site stoomt ervan, en alles gaat sneller.', 'First aired in the anime on this day in 2006. The site is steaming, and everything goes faster.']);
      const puffs = [];
      overlay((ctx, w, h, dt) => {
        if (puffs.length < 46 && Math.random() < dt * 20) puffs.push({ x: Math.random() < 0.5 ? Math.random() * w * 0.16 : w - Math.random() * w * 0.16, y: h + 20, size: 14 + Math.random() * 26, up: 70 + Math.random() * 110, life: 1 });
        for (const p of puffs) {
          p.y -= p.up * dt;
          p.size += 14 * dt;
          p.life -= dt * 0.3;
          ctx.globalAlpha = Math.max(0, p.life) * 0.28;
          ctx.fillStyle = '#ffe3ea';
          const size = Math.round(p.size / 4) * 4;
          ctx.fillRect(Math.round(p.x / 4) * 4 - size / 2, Math.round(p.y / 4) * 4, size, size * 0.7);
          ctx.fillRect(Math.round(p.x / 4) * 4 - size / 3, Math.round(p.y / 4) * 4 - size * 0.2, size * 0.66, size * 1.1);
        }
        ctx.globalAlpha = 1;
        for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].life <= 0) puffs.splice(i, 1);
      });
    },

    gear3() {
      once('gear3', '🎈', ['Gear Third', 'Gear Third'], ['Op deze dag in 2007 voor het eerst in de anime. Klik ergens op: het wordt enorm.', 'First aired in the anime on this day in 2007. Click something: it gets huge.']);
      inflate('feest-big', 900);
    },

    gear4() {
      once('gear4', '🏀', ['Gear Fourth', 'Gear Fourth'], ['Op deze dag in 2016 voor het eerst in de anime. Alles stuitert. Dat hoort zo.', 'First aired in the anime on this day in 2016. Everything bounces. That is how it should be.']);
      inflate('feest-bounce', 1000);
    },

    gear5() {
      once('gear5', '🥁', ['Gear Fifth', 'Gear Fifth'], ['Op deze dag in 2023 voor het eerst in de anime. De hele site is van rubber. Klik maar: je hoort de trommels.', 'First aired in the anime on this day in 2023. The whole site is made of rubber. Click, and you hear the drums.']);
      inflate('feest-rubber', 900);
      const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i / 7, y: 0.12 + ((i * 37) % 70) / 100, size: 40 + ((i * 29) % 50), speed: 0.006 + (i % 3) * 0.004 }));
      overlay((ctx, w, h, dt) => {
        ctx.fillStyle = '#ffffff2e';
        for (const c of clouds) {
          c.x = (c.x + c.speed * dt * 2) % 1.2;
          const x = (c.x - 0.1) * w;
          const y = c.y * h;
          // One shape, otherwise you see the circles it is made of
          ctx.beginPath();
          for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.9, 0.2, 0.7], [0.3, -0.45, 0.7]]) {
            ctx.moveTo(x + dx * c.size, y + dy * c.size);
            ctx.arc(x + dx * c.size, y + dy * c.size, r * c.size * 0.6, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      });
      addEventListener('pointerdown', () => {
        [[110, 0], [110, 0.2], [150, 0.42], [110, 0.56], [150, 0.76], [110, 0.9]].forEach(([pitch, delay]) => drum(pitch, delay, 0.35));
      });
    },
  };

  // The thing you click gets a class for a moment, and css/feest.css blows it up
  function inflate(className, time) {
    addEventListener('pointerdown', (event) => {
      const target = event.target.closest('a, button, img, h1, h2, article, .window, .achievement, canvas');
      if (!target || isCalm) return;
      target.classList.remove(className);
      void target.offsetWidth;
      target.classList.add(className);
      setTimeout(() => target.classList.remove(className), time);
    });
  }

  for (const id of holidays) PARTY[id]?.();
  root.classList.add('feest');
})();
