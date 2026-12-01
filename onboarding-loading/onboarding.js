(() => {
  'use strict';
  const canvas = document.getElementById('onboarding-main');
  const loading = document.getElementById('onboarding-loading');
  const home = document.getElementById('search-home');
  const skip = document.getElementById('skip-onboarding');
  if (!canvas || !loading || !home || !skip) return;

  function showHome() {
    loading.hidden = true;
    home.hidden = false;
    canvas.classList.add('is-skipped');
    const greeting = home.querySelector('[data-pencil-name="Personalized greeting"]');
    if (greeting) {
      greeting.tabIndex = -1;
      greeting.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  skip.addEventListener('click', showHome);
  document.querySelector('#sidebar [data-nav="New"]')?.addEventListener('click', showHome);
})();
