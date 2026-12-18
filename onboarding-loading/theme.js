(() => {
  'use strict';
  const allowSavedTheme = document.currentScript.dataset.themeStorage !== 'false';
  const valid = value => value === 'dark' || value === 'light';
  const siteBase = new URL('../', document.currentScript.src);
  const handoffPaths = new Set(['new-onboarding/', 'onboarding-loading/', 'connect-your-apps/v3/'].map(path => new URL(path, siteBase).pathname));

  function read() {
    let theme = new URL(location.href).searchParams.get('theme');
    if (!valid(theme) && allowSavedTheme) {
      try { theme = localStorage.getItem('owl-intro-theme'); } catch { /* The URL still carries the theme. */ }
    }
    return valid(theme) ? theme : null;
  }

  function set(next) {
    if (!valid(next)) return;
    const url = new URL(location.href);
    if (!valid(url.searchParams.get('theme'))) {
      url.searchParams.set('theme', read() || 'light');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    if (url.searchParams.get('theme') !== next) {
      url.searchParams.set('theme', next);
      history.pushState(history.state, '', url.pathname + url.search + url.hash);
    }
    try { localStorage.setItem('owl-intro-theme', next); } catch { /* URL retains the selection. */ }
    sync();
  }
  window.OwlFlowTheme = {read: () => read() || 'light', set};

  function sync() {
    const theme = read();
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
    const requestedDevice = new URL(location.href).searchParams.get('introDevice');
    const device = window.OwlOnboardingDevice?.read() || (['mobile', 'desktop'].includes(requestedDevice)
      ? requestedDevice : window.matchMedia('(max-width: 700px)').matches ? 'mobile' : 'desktop');
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const destination = new URL(href, location.href);
      if (destination.origin !== location.origin || !handoffPaths.has(destination.pathname.replace(/index\.html$/, ''))) return;
      if (valid(theme)) destination.searchParams.set('theme', theme);
      destination.searchParams.set('introDevice', device);
      link.href = destination.href;
    });
    window.dispatchEvent(new CustomEvent('owl-theme:change', {detail: {theme: theme || 'light'}}));
  }

  // This script runs directly after <body>, before the loading or chat content paints.
  sync();
  document.addEventListener('DOMContentLoaded', sync, {once: true});
  window.addEventListener('popstate', sync);
  window.addEventListener('owl-device:change', sync);
  window.addEventListener('owl-flow:change', sync);
  window.addEventListener('resize', sync);
})();
