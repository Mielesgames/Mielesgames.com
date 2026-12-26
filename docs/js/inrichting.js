// What hangs on the walls of the rooms of js/binnen.js, only to look at. The things you can use stay there.
//
// To add something: a line in WALLS. at: where, 0 is left and 1 is right, the same as in js/binnen.js. x: in pixels from the left
// instead. up: above the floor. wide and high: in pixels on a normal screen, on a big screen all of it grows. isHanging: from the
// ceiling, high is then how far it comes down. html: a drawing of ART, or a function that gives the html. kind: a class.
// Another file can give a room its own walls with Inrichting.add(name, list).
window.Inrichting = (function () {
  const { both } = window.Eggs;
  const svg = (box, inner, more = '') => `<svg viewBox="0 0 ${box}" aria-hidden="true"${more}><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const jar = (x, y, fill, lid = '#e0604a') => `<path fill="#dff1f5" fill-opacity=".9" d="M${x} ${y + 12}q0-6 6-6h26q6 0 6 6v42H${x}z"/><path fill="${fill}" stroke="none" d="M${x + 4} ${y + 25}q8-8 15-2t15-1v29H${x + 4}z"/><path fill="${lid}" d="M${x + 2} ${y}h34v9H${x + 2}z"/>`;
  const can = (x, y, fill) => `<path fill="${fill}" d="M${x} ${y}h30v44H${x}z"/><path fill="#fff" stroke="none" d="M${x + 6} ${y + 14}h18v12H${x + 6}z"/><path fill="#dfe3ee" d="M${x + 8} ${y - 9}h14v9H${x + 8}z"/>`;
  // The drawings are Claude's: TEKENLIJST.md
  const ART = {
    raam: svg('200 220', '<path fill="none" stroke-width="22" d="M15 15h170v180H15z"/><path fill="none" stroke="#a9683a" stroke-width="14" d="M15 15h170v180H15z"/><path fill="none" stroke-width="14" d="M100 20v170M20 100h160"/><path fill="none" stroke="#a9683a" stroke-width="7" d="M100 20v170M20 100h160"/><path fill="#c98a52" d="M2 194h196v18H2z"/>'),
    gordijn: svg('250 230', '<path fill="#8a4f26" d="M4 6h242v10H4z"/><path fill="#e0604a" d="M14 16h70q-4 70-56 124v74H14zM236 16h-70q4 70 56 124v74h14z"/><path fill="none" stroke="#a83c34" d="M32 20q0 54-10 96M56 20q-2 46-24 90M218 20q0 54 10 96M194 20q2 46 24 90"/><path fill="#f4c95d" d="M10 134h24v10H10zM216 134h24v10h-24z"/>'),
    potten: svg('260 190', `<path fill="#7a4a22" d="M4 74h252v12H4zM4 166h252v12H4zM22 86l14 14V86zM224 86v14l14-14zM22 178v10l14-10zM224 178l14 10v-10z"/>${jar(16, 20, '#d9a05b')}${jar(64, 20, '#8a4f26', '#5b7fc0')}<path fill="#fff" d="M118 40h48l-6 34h-36z"/><path fill="none" d="M166 48q14 0 10 11t-14 9M132 32q-4-7 2-12M150 32q-4-7 2-12"/>${jar(188, 20, '#ff9bc4', '#7d4ccb')}<path fill="#d9a05b" d="M16 166q0-40 34-40t34 40z"/><path fill="none" stroke="#a9683a" d="M34 136l8 12M50 132l8 12M66 138l6 10"/>${jar(100, 112, '#f4c95d', '#3f9b52')}<g fill="#d9a05b"><ellipse cx="186" cy="158" rx="30" ry="8"/><ellipse cx="184" cy="146" rx="27" ry="8"/><ellipse cx="188" cy="134" rx="24" ry="8"/></g>`),
    lijst: svg('120 130', '<path fill="#f4c95d" d="M4 4h112v122H4z"/><path fill="#7fb7a6" d="M18 18h84v94H18z"/><path fill="#5b3a24" d="M28 112q4-26 32-26t32 26z"/><circle cx="60" cy="60" r="29" fill="#d9a05b"/><g fill="#6b3a1c" stroke="none"><circle cx="42" cy="48" r="5"/><circle cx="76" cy="44" r="5"/><circle cx="80" cy="68" r="4"/><circle cx="54" cy="38" r="3"/></g><path fill="none" d="M46 58h6M66 58h6M48 70q12 12 24 0"/>'),
    lamp: svg('110 90', '<path fill="#ffe9a8" d="M38 60a17 17 0 0 0 34 0z"/><path fill="#e0604a" d="M42 12h26l36 48H6z"/><path fill="#8a8fa6" d="M46 2h18v12H46z"/>'),
    lantaarn: svg('80 110', '<path fill="none" d="M20 30q20-44 40 0"/><path fill="#5c607a" d="M14 28h52v12H14zM14 92h52v12H14z"/><path fill="#ffe08a" d="M20 40h40v52H20z"/><path fill="#ff9d3c" d="M40 54q14 18 0 30-14-12 0-30z"/><path fill="none" stroke-width="3" d="M30 40v52M50 40v52"/>'),
    buis: svg('260 30', '<path fill="#8a8fa6" d="M10 4h240v10H10z"/><path fill="#f3fbff" d="M4 14h252v11H4z"/>'),
    roldeur: svg('440 350', `<path fill="#2c3049" d="M4 4h432v346H4z"/><path fill="#a3a9c2" d="M24 34h392v316H24z"/><path fill="none" stroke="#7d84a3" d="${[78, 112, 146, 180, 214, 248, 282, 316].map((y) => `M26 ${y}h388`).join('')}"/><g fill="#26304f"><path d="M58 124h70v44H58zM185 124h70v44h-70zM312 124h70v44h-70z"/></g><path fill="none" stroke="#8fb8e8" d="M70 156l18-22M197 156l18-22M324 156l18-22"/><path fill="#f4c95d" d="M196 326h48v12h-48z"/><path fill="#5c607a" d="M0 0h440v36H0z"/>`),
    blikken: svg('210 80', `<path fill="#5c607a" d="M4 62h202v12H4z"/>${can(18, 18, '#e0532b')}${can(58, 18, '#3f9b52')}${can(98, 18, '#f4c95d')}<path fill="#3a3148" d="M142 34h50v28h-50z"/><path fill="#5b7fc0" d="M150 20h34v14h-34z"/>`),
    affiche: svg('130 160', '<path fill="#fff3d6" d="M4 4h122v152H4z"/><path fill="#6fd0ff" stroke="none" d="M14 14h102v84H14z"/><path fill="#ffdf5a" stroke="none" d="M86 24h18v18H86z"/><path fill="#e0312b" d="M22 74l12-3 12-18h32l14 18 18 5v14H22z"/><path fill="#dff1f5" d="M50 58h24l8 13H44z"/><circle cx="42" cy="90" r="9" fill="#3a3148"/><circle cx="92" cy="90" r="9" fill="#3a3148"/><path stroke="#1d1336" d="M22 116h86M22 130h60M22 144h74"/>'),
    web: svg('170 150', '<path fill="none" stroke="#efe6f5" stroke-width="2.5" stroke-opacity=".7" d="M0 0l160 26M0 0l134 82M0 0l78 132M0 0l18 146M52 8Q44 22 41 25 30 32 24 41 14 44 6 48M100 16Q88 38 84 51 62 62 50 84 30 86 11 92M148 24Q128 52 124 76 90 94 74 124 44 124 17 136"/><g fill="#1d1336"><path stroke-width="2" d="M126 80v24"/><circle cx="126" cy="112" r="8"/></g>'),
    zolder: svg('520 150', '<g fill="#e2b84a"><path d="M20 112q10-58 74-66 44-30 92 4 66-36 110 6 72-34 116 14 70-8 88 42z"/></g><path fill="none" stroke="#b58a2a" d="M70 70l24-14M130 90l30-20M196 64l26 14M262 88l26-22M330 72l28 12M404 92l24-18M100 100l22 4M450 100l18-8M300 100l24 2"/><path fill="#8a5227" d="M0 108h520v26H0z"/><path fill="none" stroke="#6b3d1b" d="M24 121h90M150 126h120M310 119h80M430 125h64"/>'),
    ladder: svg('90 440', `<path fill="none" stroke-width="15" d="M18 8v424M72 8v424"/><path fill="none" stroke="#c98a52" stroke-width="8" d="M18 8v424M72 8v424"/>${[50, 100, 150, 200, 250, 300, 350, 400].map((y) => `<path stroke-width="15" d="M18 ${y}h54"/><path stroke="#c98a52" stroke-width="8" d="M18 ${y}h54"/>`).join('')}`),
    hoefijzer: svg('80 84', '<path fill="none" stroke-width="22" d="M20 70Q2 16 40 14t20 56"/><path fill="none" stroke="#b9b4c6" stroke-width="14" d="M20 70Q2 16 40 14t20 56"/><path fill="none" stroke-width="5" d="M18 48v.1M26 26v.1M54 26v.1M62 48v.1"/>'),
    touw: svg('70 90', '<path fill="none" stroke-width="13" d="M35 34a20 24 0 1 0 .1 0z"/><path fill="none" stroke="#d9b36a" stroke-width="7" d="M35 34a20 24 0 1 0 .1 0z"/><path fill="#8a8fa6" d="M28 6h14v26H28z"/>'),
  };
  const window_ = (more = '') => `<i class="kamer-lucht"></i>${ART.raam}${more}`;
  const clock = () => {
    const now = new Date();
    const hour = window.Dagdeel?.hour?.() ?? now.getHours();
    const minutes = now.getMinutes();
    return svg('100 100', `<circle cx="50" cy="50" r="45" fill="#7a4a22"/><circle cx="50" cy="50" r="36" fill="#fff3d6"/><path stroke-width="3" d="M50 18v5M50 77v5M18 50h5M77 50h5"/><path stroke-width="6" d="M50 50V33" transform="rotate(${(Math.floor(hour) % 12) * 30 + minutes / 2} 50 50)"/><path d="M50 50V24" transform="rotate(${minutes * 6} 50 50)"/>`);
  };
  const prices = () => `<h3>${both(['Vandaag', 'Today'])}</h3>${[
    [['Koekje', 'Biscuit'], ['10 munten', '10 coins']], [['Taart', 'Cake'], ['nee', 'no']], [['Kruimel', 'Crumb'], ['gratis', 'free']], [['Geur', 'Smell'], ['inbegrepen', 'included']],
  ].map(([what, price]) => `<p><b>${both(what)}</b><b>${both(price)}</b></p>`).join('')}`;
  const lamp = (at) => ({ kind: 'lamp', at, wide: 110, high: 215, isHanging: true, html: ART.lamp });
  const tube = (at) => ({ kind: 'lamp', at, wide: 260, high: 190, isHanging: true, html: ART.buis });
  const lantern = (at, high = 235) => ({ kind: 'lamp', at, wide: 66, high, isHanging: true, html: ART.lantaarn });

  const WALLS = {
    bakery: [
      { kind: 'slinger' },
      { kind: 'raam', at: 0.135, up: 215, wide: 170, high: 187, html: window_ },
      { kind: 'gordijn', at: 0.135, up: 210, wide: 214, html: ART.gordijn },
      { kind: 'pijp', at: 0.3, up: 142, wide: 46, isToTop: true },
      { at: 0.45, up: 318, wide: 104, html: clock },
      { kind: 'bord', at: 0.62, up: 250, wide: 200, html: prices },
      { at: 0.83, up: 242, wide: 240, html: ART.potten },
      { at: 0.975, up: 262, wide: 84, html: ART.lijst },
      lamp(0.215), lamp(0.535), lamp(0.915),
    ],
    garage: [
      { kind: 'raam', at: 0.1, up: 220, wide: 160, high: 176, html: window_ },
      { kind: 'roldeur', at: 0.52, up: 0, wide: 356, html: ART.roldeur },
      { at: 0.265, up: 304, wide: 118, html: ART.affiche },
      { kind: 'neon', at: 0.52, up: 318, wide: 340, html: () => '<b>BART &amp; MAX</b>' },
      { at: 0.8, up: 262, wide: 190, html: ART.blikken },
      { at: 0.95, up: 300, wide: 104, html: clock },
      { kind: 'leiding' },
      tube(0.2), tube(0.84),
    ],
    barn: [
      { kind: 'zolder', at: 0.79, up: 398, wide: 500, html: ART.zolder },
      { at: 0.76, up: 0, wide: 82, html: ART.ladder },
      { kind: 'raam', at: 0.27, up: 262, wide: 150, high: 165, html: window_ },
      { x: 64, up: 196, wide: 54, html: ART.hoefijzer },
      { at: 0.45, up: 250, wide: 62, html: ART.touw },
      { kind: 'web', x: 84, wide: 168, isHanging: true, html: ART.web },
      { kind: 'balk' },
      lantern(0.13, 215), lantern(0.5), lantern(0.9, 250),
    ],
  };

  // The html for one room. zoom: how much bigger than normal. width: of the room, in real pixels
  function dress(kind, zoom, width) {
    const list = WALLS[kind];
    if (!list) return '';
    const px = (much) => `${(much * zoom).toFixed(1)}px`;
    return `<div class="kamer-wand" aria-hidden="true">${list.map((one) => {
      const style = [];
      if (one.wide) {
        style.push(`left:${(one.x === undefined ? 130 * zoom + (width - 170 * zoom) * one.at : one.x * zoom).toFixed(1)}px`, `width:${px(one.wide)}`);
        if (one.isHanging) style.push('top:0', one.high ? `height:${px(one.high)}` : '');
        else style.push(`bottom:calc(var(--grond) + ${px(one.up)})`, one.isToTop ? 'top:0' : one.high ? `height:${px(one.high)}` : '');
      }
      return `<div class="kamer-ding${one.kind ? ` kamer-${one.kind}` : ''}" style="${style.join(';')}">${typeof one.html === 'function' ? one.html() : one.html || ''}</div>`;
    }).join('')}</div><div class="kamer-schemer" aria-hidden="true"></div>`;
  }

  return { dress, ART, lamp, tube, clock, window: window_, svg, add(kind, list) { WALLS[kind] = list; } };
})();
