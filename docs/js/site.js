// The language of the whole site, the games included: 'nl' or 'en'.
//
// Texts are in the HTML in both languages, marked with lang="nl" and lang="en". style.css hides the
// language that is not chosen. This file is loaded in the <head>, so the page never shows the wrong one first.

function getLanguage() {
  try {
    const saved = localStorage.getItem('language');
    if (saved) return saved;
  } catch {
    // Some browsers block storage in private mode
  }
  return navigator.language.startsWith('nl') ? 'nl' : 'en';
}

function showLanguage(language = getLanguage()) {
  document.documentElement.lang = language;
  window.Adres?.show(language); // js/adres.js: /winkel or /shop

  // Pages with a translated title have it in <title data-nl="…" data-en="…">
  const title = document.querySelector('title')?.dataset[language];
  if (title) document.title = title;

  // Not when js/flurps.js is on: then neither of the two is chosen
  const isFlurps = document.documentElement.classList.contains('flurps');
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', !isFlurps && button.dataset.language === language);
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-language]');
  if (!button) return;
  try {
    localStorage.setItem('language', button.dataset.language);
  } catch {
    // Not saved, so the choice only counts for this page
  }
  showLanguage(button.dataset.language);
});

showLanguage();
document.addEventListener('DOMContentLoaded', () => showLanguage());

// The language can also change in a game or in another tab
window.addEventListener('pageshow', (event) => event.persisted && showLanguage());
window.addEventListener('storage', () => showLanguage());
