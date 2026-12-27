// The arena: waves of enemies, one after the other, with a present after every wave. The fight itself, WAVES and PRESENTS are in
// js/gevecht.js (kind 'arena'). This is the room of js/binnen.js where it begins. You come here through the hole behind the poster in
// the garage, and after your first fight it is on the map of js/kaart.js. In the console: mieles.arena().
(function () {
  if (!window.Binnen) return;
  const { read, unlock } = window.Eggs;
  const svg = (box, inner) => `<svg viewBox="0 0 ${box}" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const fan = (x, y, color) => `<path fill="${color}" d="M${x - 17} ${y + 44}q0-26 17-26t17 26z"/><circle cx="${x}" cy="${y}" r="15" fill="${color}"/><path stroke-width="3" d="M${x - 5} ${y - 2}v2M${x + 5} ${y - 2}v2"/><path fill="none" stroke-width="3" d="M${x - 5} ${y + 6}q5 5 10 0"/>`;
  // The drawings are Claude's: TEKENLIJST.md
  const ART = {
    arenagat: svg('90 120', '<path fill="#120b24" d="M10 60q-4-44 34-50 40 0 38 46-2 56-36 56-34-2-36-52z"/><path fill="#fff3d6" d="M4 4h82v26l-14 8 14 12v16L58 52 40 74 22 60 4 76z"/><path fill="none" stroke-width="3" d="M16 18h54M20 32h36M16 46h16"/><path fill="none" stroke="#d9484a" stroke-width="5" d="M62 14l10 10M72 14L62 24"/>'),
    gong: svg('150 190', '<path fill="none" stroke-width="14" d="M18 184V16h114v168"/><path fill="none" stroke="#a9683a" stroke-width="7" d="M18 184V16h114v168"/><path fill="none" d="M52 18v28M98 18v28"/><circle cx="75" cy="90" r="46" fill="#d99a2b"/><circle cx="75" cy="90" r="30" fill="#f4c95d"/><circle cx="75" cy="90" r="10" fill="#d99a2b"/>'),
    daagbord: '<svg viewBox="0 0 130 190" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M58 130h14v56H58z"/><path fill="#fff3d6" d="M6 6h118v130H6z"/><path fill="#3a1d6b" d="M16 16h98v84H16z"/><path fill="none" stroke-width="5" d="M24 116h82"/></g><image href="/assets/Home/shadow-toaf.png" x="24" y="20" width="82" height="78"/></svg>',
    scorebord: svg('200 130', '<path fill="#3a3148" d="M6 6h188v118H6z"/><path fill="#120b24" d="M18 18h164v94H18z"/><path fill="none" stroke="#7fd36a" stroke-width="6" d="M36 90V62h16v28M66 90V42h16v48M96 90V54h16v36M126 90V32h16v58"/><path fill="#f4c95d" d="M154 34h18v12q-2 12-9 12t-9-12zM159 58h8v12h-8z"/>'),
    tribune: svg('700 306', `<path fill="#4a2f1d" d="M24 146h16v158H24zM236 146h16v158h-16zM448 146h16v158h-16zM660 146h16v158h-16z"/><path fill="none" stroke="#4a2f1d" stroke-width="7" d="M40 296l196-140M252 156l196 140M464 296l196-140"/><path fill="#5b3a24" d="M4 62h692v84H4z"/><path fill="#7a4a22" d="M4 62h692v14H4zM4 102h692v12H4z"/><g class="publiek">${['#e0604a', '#7fd36a', '#6fb1ff', '#f4c95d', '#c77dd6', '#ff9bc4', '#8fd6b4', '#e8c983', '#d99a2b', '#6fd0ff'].map((color, i) => fan(44 + i * 68, 28 + (i % 3) * 8, color)).join('')}</g>`),
  };
  const best = () => Number(read('arena', {})?.best) || 0;
  let isBusy = false;
  let isFromGarage = false;
  async function fight(foe, room) {
    if (isBusy) return;
    isBusy = true;
    const before = best();
    room.lines.length = 0;
    const end = await window.Vecht?.(foe, { place: 'arena' });
    isBusy = false;
    if (!room.el.isConnected) return;
    const now = best();
    if (foe.kind !== 'arena') return room.say(room.me, end === 'won' ? ['Hij zegt dat hij me liet winnen. Tuurlijk.', 'He says he let me win. Sure.'] : ['Volgende keer. Eerst een broodje.', 'Next time. First a sandwich.'], 3);
    room.say(room.me, now > before ? [`Een record! Golf ${now}!`, `A record! Wave ${now}!`] : ['Mijn benen zijn pudding. Lekkere pudding.', 'My legs are pudding. Tasty pudding.'], 3);
  }
  const DOES = {
    arenagat(one, room) {
      if (one.isOpen) return true;
      one.isOpen = true;
      room.say(room.me, ['Er zit een GAT achter die poster. Ik hoor gejuich.', 'There is a HOLE behind that poster. I hear cheering.'], 1.8);
      setTimeout(() => { if (room.el.isConnected && !room.me.isHeld) room.go('arena'); }, 1600);
      return true;
    },
    gong(one, room) {
      room.say(room.me, ['*GONNNNG*', '*GONNNNG*'], 1.2);
      setTimeout(() => { if (room.el.isConnected) fight({ kind: 'arena' }, room); }, 700);
      return true;
    },
    daagbord(one, room) {
      room.say(room.me, ['SHADOW TOAF! Kom maar op! ...Als het uitkomt!', 'SHADOW TOAF! Bring it on! ...If you have time!'], 1.4);
      setTimeout(() => { if (room.el.isConnected) fight({ kind: 'toaf' }, room); }, 1100);
      return true;
    },
    scorebord(one, room) {
      const level = window.Gevecht?.level;
      room.say(room.me, best() ? [`Mijn record: golf ${best()}.${level ? ` En ik ben level ${level}.` : ''}`, `My record: wave ${best()}.${level ? ` And I am level ${level}.` : ''}`] : ['Nog geen record. Behalve van niks doen.', 'No record yet. Except for doing nothing.'], 3);
      return true;
    },
  };
  window.Binnen.add({
    arena: {
      name: ['De Arena', 'The Arena'],
      isLocked: true, // everybody is on the stand
      hello: ['Een arena! Achter de garage! Natuurlijk!', 'An arena! Behind the garage! Of course!'],
      exit: { art: 'deur', wide: 86, name: ['Eruit', 'Out'], to: () => (isFromGarage ? 'garage' : null) },
      start(api, isFromStreet) { isFromGarage = !isFromStreet; },
      things: [
        { art: 'tribune', at: 0.5, wide: 760, isBehind: true },
        { art: 'daagbord', at: 0.25, wide: 120, name: ['Shadow Toaf uitdagen', 'Challenge Shadow Toaf'], does: 'daagbord', lines: [['...', '...']] },
        { art: 'gong', at: 0.54, wide: 150, name: ['Op de gong slaan: golven van vijanden', 'Hit the gong: waves of enemies'], does: 'gong', lines: [['...', '...']] },
        { art: 'scorebord', at: 0.86, wide: 180, up: 40, name: () => [`Record: golf ${best()}`, `Record: wave ${best()}`], does: 'scorebord', lines: [['...', '...']] },
      ],
    },
  }, ART, DOES);
  window.Binnen.extra('garage', { art: 'arenagat', at: 0.672, wide: 78, up: 120, name: ['Een poster. Er waait iets achter', 'A poster. There is a draught behind it'], does: 'arenagat', lines: [['...', '...']] });
  addEventListener('DOMContentLoaded', () => {
    if (window.mieles) window.mieles.arena = () => {
      unlock('console');
      const button = Object.assign(document.createElement('button'), { hidden: true });
      button.dataset.place = 'arena';
      document.querySelector('.map')?.append(button);
      button.click();
      button.remove();
      return '🥊';
    };
  });
})();
