// The status page on /status. The first list is real: it asks for every page once. The second list is nonsense.

(async function () {
  const { both } = window.Eggs;
  const $ = (id) => document.getElementById(id);
  const PAGES = [
    ['/', 'Homepage', 'Homepage'],
    ['/games', 'De arcade', 'The arcade'],
    ['/avatar', 'Het pashokje', 'The fitting room'],
    ['/winkel', 'De winkel', 'The shop'],
    ['/gereedschap', 'De gereedschapskist', 'The toolbox'],
    ['/spel', 'De spellendoos', 'The game box'],
    ['/kippenschuur', 'De Kippenschuur', 'The Chicken Barn'],
    ['/komeetlus', 'Komeetlus', 'Comet Loop'],
    ['/bungelbrigade', 'De Bungelbrigade', 'The Dangle Brigade'],
    ['/gerepareerd', 'Gerepareerd!', 'Fixed It!'],
    ['/tantekijktniet', 'Tante Kijkt Niet', "Auntie's Not Looking"],
    ['/wormpjesjournaal', 'Het Wormpjesjournaal', 'The Little Worm News'],
    ['/puntkomma', 'Puntkomma!', 'Semicolon!'],
    ['/nogeenwormpje', 'Nog Een Wormpje', 'One More Worm'],
    ['/liftliedje', 'Einde van het Liedje', 'Hold That Tune'],
    ['/vouwdezee', 'Vouw de Zee Op', 'Fold Up the Sea'],
    ['/vijfuur', 'Is het al vijf uur?', 'Is It Five Yet?'],
    ['/wrokduif', 'Wrokduif', 'Grudge Pigeon'],
  ];
  const row = (state, name, text) => `<li class="status-${state}"><span>${name}</span><b>${text}</b></li>`;
  const link = ([url, nl, en]) => `<a href="${url}">${both([nl, en])}</a>`;

  $('status-real').innerHTML = PAGES.map((page) => row('busy', link(page), both(['Even kijken…', 'Checking…']))).join('');
  const results = await Promise.all(PAGES.map(async (page, i) => {
    let state = 'down';
    let text = both(['Ligt eruit', 'Down']);
    const start = performance.now();
    try {
      const answer = await fetch(page[0], { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (answer.ok) {
        state = 'up';
        text = `${both(['Doet het', 'Works'])} (${Math.round(performance.now() - start)} ms)`;
      }
    } catch {
      // No answer, so it is down. Or you are offline
    }
    $('status-real').children[i].outerHTML = row(state, link(page), text);
    return state === 'up';
  }));

  const broken = results.filter((isUp) => !isUp).length;
  $('status-all').className = `status-banner status-${broken ? 'down' : 'up'}`;
  $('status-all').innerHTML = both(!broken ? ['Alles doet het. Verdacht.', 'Everything works. Suspicious.']
    : broken === PAGES.length ? ['Niks doet het. Of jij hebt geen internet.', 'Nothing works. Or you have no internet.']
      : [`${broken} van de ${PAGES.length} pagina's doen het niet. Wij wisten van niks.`, `${broken} of the ${PAGES.length} pages do not work. This is news to us.`]);
})();
