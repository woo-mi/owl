/* Theme the onboarding embed without touching its conversation or playback clock. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (root.dataset.introPreview !== '1') return;

  function applyTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') return;
    root.dataset.theme = theme;
  }

  // Run in the head so the first frame already matches the parent theme.
  applyTheme(new URL(location.href).searchParams.get('theme') === 'dark' ? 'dark' : 'light');

  if (window.parent === window) return;
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin ||
        event.data?.type !== 'owl-intro-preview:theme') return;
    applyTheme(event.data.theme);
  });
})();
