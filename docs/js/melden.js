// Reporting something that is not okay: a game that somebody sent you, or a friend with a nasty name or avatar. Only the owner
// of the site sees it, on /vrienden (server: report() in server/src/leden.js). No text of your own: only one of WHY.
//
//   Melden.open({ kind: 'game' or 'persoon', id, name }, done)   the window; done is called when it was sent
window.Melden = (() => {
  // A new one: also REASONS in server/src/leden.js
  const WHY = [
    ['Gemeen of pesten', 'Mean, or bullying'],
    ['Niet geschikt voor kinderen', 'Not suitable for children'],
    ['Nare naam, of iemands echte naam', 'A nasty name, or somebody\'s real name'],
    ['Iets anders', 'Something else'],
  ];
  const PROBLEMS = {
    slow: ['Je hebt net al veel gemeld. Probeer het over een uurtje nog eens.', 'You reported a lot just now. Try again in an hour.'],
    login: ['Je bent uitgelogd. Log opnieuw in bij Vrienden.', 'You are logged out. Log in again at Friends.'],
    what: ['Dit kan ik niet meer vinden. Misschien is het al weg.', 'I cannot find this any more. Maybe it is gone already.'],
    offline: ['Het is niet verstuurd. Probeer het zo nog eens.', 'It was not sent. Try again in a moment.'],
  };
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;

  function open({ kind, id, name }, done = () => {}) {
    const box = document.createElement('dialog');
    box.className = 'report';
    box.setAttribute('aria-labelledby', 'report-title');
    box.innerHTML = `<form method="dialog">
      <h2 id="report-title">${both(['Melden', 'Report'])}: <b></b></h2>
      <fieldset><legend>${both(['Wat is er mis?', 'What is wrong?'])}</legend>
        ${WHY.map((line, i) => `<label><input type="radio" name="why" value="${i}" required> ${both(line)}</label>`).join('')}</fieldset>
      <p>${both(kind === 'game'
    ? ['Mielesgames kijkt er dan naar, en ziet de game en de bijnaam van wie hem stuurde. Jouw naam staat er niet bij. De game gaat bij jou weg.', 'Mielesgames will look at it, and sees the game and the nickname of who sent it. Your name is not with it. The game goes away for you.']
    : ['Mielesgames kijkt er dan naar, en ziet de bijnaam en de avatar, ook wat er zelf aan getekend is. Jouw naam staat er niet bij. Wil je geen vrienden meer zijn? Kies dan ook Verwijderen.', 'Mielesgames will look at it, and sees the nickname and the avatar, also what was drawn on it. Your name is not with it. Do you not want to be friends any more? Then choose Remove as well.'])}</p>
      <p class="report-says" role="status"></p>
      <footer><button type="submit" class="report-go">${both(['Melden', 'Report'])}</button><button type="button" class="report-close">${both(['Annuleren', 'Cancel'])}</button></footer>
    </form>`;
    box.querySelector('h2 b').textContent = name || 'Game'; // never as HTML
    const [form, says, go, close] = ['form', '.report-says', '.report-go', '.report-close'].map((one) => box.querySelector(one));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      go.disabled = true;
      try {
        await window.Profiel.ask('melden', { kind, id, why: Number(new FormData(form).get('why')) });
        go.remove();
        box.querySelector('fieldset').remove();
        form.querySelector('p').remove();
        says.innerHTML = both(['Verstuurd. Goed dat je het zegt!', 'Sent. Good that you said something!']);
        close.innerHTML = both(['Sluiten', 'Close']);
        close.focus();
        done();
      } catch (error) {
        go.disabled = false;
        says.innerHTML = both(PROBLEMS[error.message] || PROBLEMS.offline);
      }
    });
    close.addEventListener('click', () => box.close());
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  }

  return { WHY, open };
})();
