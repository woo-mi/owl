(() => {
  'use strict';
  const loadingPage = new URL('../onboarding-loading/?chatVersion=v3', document.currentScript.src);

  function open({name, color, studio} = {}) {
    const destination = new URL(loadingPage);
    destination.searchParams.set('theme', window.OwlIntroTheme?.read() || 'light');
    destination.searchParams.set('introDevice', window.OwlOnboardingDevice?.read() || 'desktop');
    // Carry this visit's Owl even when browser storage is unavailable.
    destination.hash = new URLSearchParams({owl: JSON.stringify({
      name, color, studio: window.Owl3DArtwork.normalize(studio)
    })}).toString();
    // Replace step 00 so Back returns to the preceding onboarding stage.
    window.location.replace(destination.href);
  }

  window.OwlHome = Object.freeze({open, close() {}});
})();
