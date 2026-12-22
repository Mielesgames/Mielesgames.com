// The patch notes on /patchnotes: the commits of this site, from the public API of GitHub, each with a score for how
// much its message tells you. GitHub allows 60 questions per hour, so the answer is kept for this tab.

(async function () {
  const { both } = window.Eggs;
  const list = document.getElementById('patches');
  const REPO = 'Mielesgames/Mielesgames.com';
  const KEY = 'patchnotes';

  // From 1 to 10. Words that say nothing do not count
  const VAGUE = ['update', 'updated', 'yes', 'aha', 'commit', 'fix', 'game', 'games', 'nieuwe', 'pagina', 'page', 'gone', 'move', 'oopsie', 'whoopsie', 'again', 'that', 'lets', 'could', 'hard', 'another', 'the', 'end', 'day', 'try', 'how', 'yet', 'build', 'deze', 'keer', 'echt'];
  function score(message) {
    const words = new Set(message.toLowerCase().match(/\p{L}{3,}/gu) || []);
    const useful = [...words].filter((word) => !VAGUE.includes(word)).length;
    return Math.min(10, 1 + useful * 2 + (words.size > useful ? 1 : 0) - (words.size === 1 && !useful ? 1 : 0));
  }
  const COMMENTS = [
    [1, 'Niemand weet wat hier gebeurd is.', 'Nobody knows what happened here.'],
    [3, 'De ontwikkelaar weet er vast meer van.', 'The developer probably knows more.'],
    [6, 'Je kunt je er iets bij voorstellen.', 'You can sort of picture it.'],
    [9, 'Helder. Wie heeft dit geschreven?', 'Clear. Who wrote this?'],
    [10, 'Dit is bijna documentatie.', 'This is almost documentation.'],
  ];

  async function load() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY));
      if (Array.isArray(saved)) return saved;
    } catch {
      // Nothing saved: ask again
    }
    const answer = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=60`, { signal: AbortSignal.timeout(10000) });
    if (!answer.ok) throw new Error(answer.status);
    const commits = (await answer.json())
      .map(({ sha, commit }) => ({ sha: sha.slice(0, 7), date: commit.committer.date, message: commit.message.split('\n')[0] }))
      .filter(({ message }) => !message.startsWith('Merge '));
    try {
      sessionStorage.setItem(KEY, JSON.stringify(commits));
    } catch {
      // Then it asks again next time
    }
    return commits;
  }

  let commits;
  try {
    commits = await load();
  } catch {
    list.innerHTML = `<li class="patch">${both(['GitHub geeft geen antwoord. Dit is dan patch 0.0: er is niks veranderd, denken we.', 'GitHub does not answer. So this is patch 0.0: nothing changed, we think.'])}</li>`;
    return;
  }

  let total = 0;
  list.replaceChildren(...commits.map(({ sha, date, message }, i) => {
    const points = score(message);
    total += points;
    const item = document.createElement('li');
    item.className = 'patch';
    const when = new Date(date);
    const day = ['nl', 'en'].map((l) => when.toLocaleDateString(l, { dateStyle: 'long' }));
    item.innerHTML = `<h2>1.${commits.length - i}</h2><div><p class="patch-message"></p><p class="patch-score"><span class="patch-bar" style="--score: ${points}" aria-hidden="true"></span> ${both([`Beschrijvendheid: ${points}/10.`, `Descriptiveness: ${points}/10.`])} ${both(COMMENTS.find(([most]) => points <= most).slice(1))}</p><p class="patch-when">${both(day)} · <a></a></p></div>`;
    item.querySelector('.patch-message').textContent = message; // text, never html
    const link = item.querySelector('a');
    link.textContent = sha;
    link.href = `https://github.com/${REPO}/commit/${encodeURIComponent(sha)}`;
    return item;
  }));
  const average = (total / Math.max(1, commits.length)).toFixed(1);
  document.getElementById('patches-average').innerHTML = both([`Gemiddelde beschrijvendheid: ${average.replace('.', ',')} van de 10. Er is ruimte voor groei.`, `Average descriptiveness: ${average} out of 10. There is room for growth.`]);
})();
