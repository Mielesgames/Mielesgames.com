// The list on /prestaties. The achievements themselves are in js/eggs.js.

const { ACHIEVEMENTS, both } = window.Eggs;
const list = document.querySelector('.achievements-list');
const count = document.querySelector('.achievements-count');
const bar = document.querySelector('.achievements-bar span');
const reset = document.querySelector('.achievements-reset');

// An achievement that you can do again. Not for people who do not want things to move: there is no player 1 then
const AGAIN = matchMedia('(prefers-reduced-motion: reduce)').matches ? {} : { speler: ['/#speel', ['▶ Nog een keer lopen', '▶ Walk again']] };

function show() {
  const got = Eggs.unlocked();
  const number = ACHIEVEMENTS.filter((a) => got[a.id]).length;
  count.innerHTML = number === ACHIEVEMENTS.length
    ? both(['Alles! Heb je ook nog gewerkt vandaag?', 'Everything! Did you do any work today?'])
    : both([`${number} van de ${ACHIEVEMENTS.length}. De rest is verstopt op de site.`, `${number} of ${ACHIEVEMENTS.length}. The rest is hidden on the site.`]);
  bar.style.width = `${(number / ACHIEVEMENTS.length) * 100}%`;
  reset.hidden = number === 0;

  list.innerHTML = ACHIEVEMENTS.map((a) => {
    if (!got[a.id]) {
      return `<li class="achievement locked"><span class="achievement-icon" aria-hidden="true">?</span><div><h2>???</h2><p>${both(a.hint)}</p></div></li>`;
    }
    const date = new Date(got[a.id]);
    const day = isNaN(date) ? '' : `<time datetime="${date.toISOString()}">${both(['nl', 'en'].map((language) => date.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' })))}</time>`;
    return `<li class="achievement"><span class="achievement-icon" aria-hidden="true">${a.icon}</span><div><h2>${both(a.name)}</h2><p>${both(a.text)}</p>${day}${AGAIN[a.id] ? `<a class="achievement-again" href="${AGAIN[a.id][0]}">${both(AGAIN[a.id][1])}</a>` : ''}</div></li>`;
  }).join('');
}

// Two clicks, so nobody loses everything by accident
let sure = false;
reset.addEventListener('click', () => {
  if (!sure) {
    sure = true;
    reset.innerHTML = both(['Echt alles weggooien? Klik nog een keer', 'Really throw it all away? Click again']);
    return;
  }
  sure = false;
  Eggs.reset();
  reset.innerHTML = both(['Opnieuw beginnen', 'Start over']);
  show();
});
reset.addEventListener('blur', () => {
  sure = false;
  reset.innerHTML = both(['Opnieuw beginnen', 'Start over']);
});

show();
// A new one can come in while you are looking at the page, or in another tab
addEventListener('prestatie', show);
addEventListener('storage', show);
