(() => {
  'use strict';
  const allowSavedTheme = document.currentScript.dataset.themeStorage !== 'false';
  const valid = value => value === 'dark' || value === 'light';
  const siteBase = new URL('../', document.currentScript.src);
  const handoffPaths = new Set(['new-onboarding/', 'onboarding-loading/', 'connect-your-apps/v3/'].map(path => new URL(path, siteBase).pathname));

  function sync() {
    let theme = new URL(location.href).searchParams.get('theme');
    if (!valid(theme) && allowSavedTheme) {
      try { theme = localStorage.getItem('owl-intro-theme'); } catch { /* The URL still carries the theme. */ }
    }
    if (!valid(theme)) {
      delete document.documentElement.dataset.theme;
      delete document.body.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
      document.body.dataset.theme = theme;
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#17191d' : '#ffffff');
    document.querySelectorAll('.owl-profile-theme-options button').forEach(button => {
      const selected = button.getAttribute('aria-label') === `${theme === 'dark' ? 'Dark' : 'Light'} theme`;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (valid(theme)) document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const destination = new URL(href, location.href);
      if (destination.origin !== location.origin || !handoffPaths.has(destination.pathname.replace(/index\.html$/, ''))) return;
      destination.searchParams.set('theme', theme);
      link.href = destination.href;
    });
  }

  // This script runs directly after <body>, before the loading or chat content paints.
  sync();
  document.addEventListener('DOMContentLoaded', sync, {once: true});
  window.addEventListener('popstate', sync);
})();
