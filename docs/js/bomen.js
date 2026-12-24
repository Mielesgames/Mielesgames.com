// The trees next to the homepage (js/wereld.js) have a name and a real birthday, see TREES. On that day a tree wears a hat, and
// who walks past congratulates it. On other days it tells you how long it still takes. In the console: mieles.jarig('Els').
window.Bomen = (function () {
  const { unlock } = window.Eggs;
  // born: [year, month, day]
  const TREES = {
    Els: [1952, 6, 24],
    Eikelien: [1803, 10, 5],
    'Berk-Jan': [1987, 3, 21],
    Linde: [2019, 1, 4],
  };
  const COLOURS = ['#ff4fa0', '#ffe14a', '#ff8a30', '#c070ff', '#60d0ff', '#ffffff'];
  const party = new Set(); // whose birthday it is because of the console
  const all = {}; // name: the element
  const asked = {};

  const now = new Date();
  const isToday = (name) => TREES[name][1] === now.getMonth() + 1 && TREES[name][2] === now.getDate();
  const isBirthday = (name) => isToday(name) || party.has(name);
  function nights(name) {
    const [, month, day] = TREES[name];
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const next = [0, 1].map((more) => Date.UTC(now.getFullYear() + more, month - 1, day)).find((date) => date > today);
    return Math.round((next - today) / 86400000);
  }
  // How old it is, or will be at the next birthday
  const age = (name) => {
    const [year, month, day] = TREES[name];
    const isOver = !isBirthday(name) && (now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() > day));
    return now.getFullYear() - year + (isOver ? 1 : 0);
  };

  function confetti(el) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 26; i++) {
      const bit = document.createElement('i');
      bit.className = 'tree-confetti';
      bit.style.background = COLOURS[i % COLOURS.length];
      el.append(bit);
      const x = (Math.random() - 0.5) * 260;
      const y = -60 - Math.random() * 130;
      bit.animate([{ transform: 'none' }, { transform: `translate(${x * 0.7}px, ${y}px) rotate(200deg)`, easing: 'ease-in', offset: 0.35 }, { transform: `translate(${x}px, 190px) rotate(700deg)`, opacity: 0.4 }], { duration: 1500 + Math.random() * 900, easing: 'ease-out' }).finished.catch(() => {}).then(() => bit.remove());
    }
  }

  // What a tree says after a click, another line every time
  function line(name) {
    const turn = asked[name] = (asked[name] ?? -1) + 1;
    if (isBirthday(name)) {
      confetti(all[name]);
      if (isToday(name)) unlock('boomjarig');
      const lines = [
        ['HOERA, IK BEN JARIG!', 'HOORAY, IT IS MY BIRTHDAY!'],
        [`Ik ben ${name} en ik word ${age(name)}. Geen rimpels. Wel ringen.`, `I am ${name} and I am turning ${age(name)}. No wrinkles. Just rings.`],
        ['Is er taart? Geen boomstam, graag.', 'Is there cake? Not a yule log, please.'],
        ['Ik geef een feestje. Hier. Ik kan niet weg.', 'I am having a party. Here. I cannot leave.'],
      ];
      return lines[turn % lines.length];
    }
    const left = nights(name);
    const lines = [
      [`Hoi. Ik ben ${name}.`, `Hi. I am ${name}.`],
      left === 1 ? ['Morgen ben ik jarig! MORGEN!', 'Tomorrow is my birthday! TOMORROW!'] : [`Nog ${left} nachtjes slapen, dan ben ik jarig.`, `${left} more nights, and then it is my birthday.`],
      [`Dan word ik ${age(name)}. Tel mijn ringen maar na.`, `I will be ${age(name)}. Feel free to count my rings.`],
      ['Ik wil graag een vogelhuisje. Zegt het voort.', 'I would like a birdhouse. Spread the word.'],
    ];
    return lines[turn % lines.length];
  }

  const DECORATION = `<svg class="tree-party" viewBox="0 0 40 58" aria-hidden="true">
    ${[[9, 14, 0], [16, 8, 1], [27, 11, 2], [31, 20, 3], [7, 25, 4], [15, 20, 5], [23, 27, 0], [33, 31, 1], [12, 33, 2], [25, 18, 4]].map(([x, y, colour]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${COLOURS[colour]}"/><circle cx="${x}" cy="${y}" r=".6" fill="#8a5a2b"/>`).join('')}
    <g stroke="#1d1336" stroke-linejoin="round"><path fill="#c4cd26" d="M20-13L26 2H14z"/><path stroke="#ff4fa0" stroke-width="1.6" d="M17-5l5 3M15.500 0l3 1.500"/><circle cx="20" cy="-13" r="2.200" fill="#ff4fa0"/>
    <path fill="none" stroke-width=".7" d="M3 45Q-4 40-3 30M37 45q7-6 6-17"/><ellipse cx="-3" cy="25" rx="4.500" ry="5.500" fill="#60d0ff"/><ellipse cx="43" cy="22" rx="4.500" ry="5.500" fill="#ff8a30"/></g></svg>`;
  function dress(name, el = all[name]) {
    all[name] = el;
    if (!isBirthday(name) || el.classList.contains('is-jarig')) return;
    el.classList.add('is-jarig');
    el.querySelector('button').insertAdjacentHTML('beforeend', DECORATION);
  }

  // ---------- who walks past on that day. js/voorbijgangers.js lends its tools ----------
  const GIFT = '<svg viewBox="0 0 44 44"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#c070ff" d="M5 18h34v22H5z"/><path fill="#ff4fa0" d="M18 18h8v22h-8zM22 17C12 15 10 4 16 4s6 9 6 13zM22 17c10-2 12-13 6-13s-6 9-6 13z"/></g></svg>';
  function guests({ road, walkers, add, begin, during, idle, walkTo, put, size, width, tell, pose, isCalm, isStage, canStop }) {
    let last = -Infinity;
    const place = (el) => {
      const box = el.getBoundingClientRect();
      return (box.left + box.right) / 2 - road.getBoundingClientRect().left;
    };
    function* answer(w, name, words) {
      window.Wereld.words(all[name], words);
      yield* idle(w, 2.4);
    }
    const cheer = (w, seconds) => during(seconds, (t, time) => { w.pose = pose('win', 'juichen', time); });
    const ACTS = [
      function* (w, name) {
        yield* tell(w, [`Hé, ${name}! Gefeliciteerd!`, `Hey, ${name}! Happy birthday!`], 1.8);
        w.talk = 0;
        yield* tell(w, [`♪ Lang zal ${name} leeeeven ♪`, `♪ Happy birthday, dear ${name} ♪`], 0.3);
        yield* cheer(w, 2.2);
        yield* tell(w, ['♪ In de lucht, in de bodem ♪', '♪ Roots and leaves and all ♪'], 1.8);
        yield* answer(w, name, ['Prachtig. Ik krijg er kippenvel van. Op mijn bast.', 'Beautiful. It gives me goosebumps. On my bark.']);
      },
      function* (w, name) {
        yield* tell(w, [`${name}! Ik heb iets voor je.`, `${name}! I got you something.`], 1.7);
        const gift = put(GIFT, 'set-prop');
        gift.style.width = `${46 * size()}px`;
        const x = w.x + w.dir * 62 * size();
        gift.style.transform = `translate(${x}px, ${-w.lane}px) translateX(-50%)`;
        try {
          yield* during(0.8, () => { w.pose = { body: 26, rightArm: -70, leftArm: -60 }; });
          yield* idle(w, 0.8);
          yield* tell(w, ['Een pakje water. En een pak papier. O. Oeps.', 'A pack of water. And a pack of paper. Oh. Oops.'], 2.3);
          yield* answer(w, name, ['...Dat was mijn neef.', '...That was my cousin.']);
        } finally {
          gift.remove();
        }
      },
      function* (w, name) {
        yield* tell(w, [`${age(name)} jaar! Je ziet er geen dag ouder uit dan ${Math.max(1, age(name) - 1)}.`, `${age(name)} years! You do not look a day over ${Math.max(1, age(name) - 1)}.`], 2.5);
        yield* walkTo(w, place(all[name]) - w.dir * 30 * size());
        yield* during(1.8, (t) => { w.pose = { body: 10, rightArm: -88, leftArm: -84, head: 8 + Math.sin(t * 6) * 3 }; });
        yield* answer(w, name, ['Een knuffel! Van een mens! Nu ben ík eens aan de beurt.', 'A hug! From a human! That was about time.']);
        yield* tell(w, ['Er zit hars op mijn trui.', 'There is resin on my jumper.'], 1.7);
      },
    ];
    let turn = Math.floor(Math.random() * ACTS.length);
    function* congratulate(w, name) {
      const { dir } = w;
      try {
        turn += 1;
        yield* ACTS[turn % ACTS.length](w, name);
      } finally {
        w.dir = dir;
        last = performance.now();
      }
    }

    window.mieles.jarig = (name) => {
      unlock('console');
      const names = Object.keys(TREES);
      const who = name ? names.find((one) => one.toLowerCase() === String(name).toLowerCase()) : names.find((one) => one === 'Berk-Jan');
      if (!who) return names.map((one) => `${one}: ${TREES[one][2]}-${TREES[one][1]}`).join(', ');
      party.add(who);
      dress(who);
      const x = place(all[who]);
      window.Wereld.look(x, true);
      if (!isCalm) setTimeout(() => add({ avatar: Avatar.random(), lines: [['Er is hier een boom jarig!', 'It is the birthday of a tree!']], isTreeGuest: true }, 'left').catch(() => {}), 1100);
      return '🎂';
    };

    return {
      // Somebody who walks, on the street next to the homepage too. True: he goes and congratulates
      move(w) {
        if (isStage() || w.isShy || (w.isSure && !w.person.isTreeGuest) || w.person.isAsked || !(w.person.isTreeGuest || (performance.now() - last > 20000 && canStop(w)))) return false;
        const name = Object.keys(all).find((one) => {
          if (!isBirthday(one) || w.guestOf?.has(one)) return false;
          const far = (place(all[one]) - w.x) * w.dir;
          return far > 30 && far < 120;
        });
        if (!name) return false;
        (w.guestOf ??= new Set()).add(name);
        if (!w.person.isTreeGuest && Math.random() < 0.4) return false; // did not get an invitation
        last = performance.now();
        begin(w, congratulate(w, name));
        return true;
      },
    };
  }

  return { line, dress, guests };
})();
