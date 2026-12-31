(() => {
  'use strict';
  const storageKey = 'customize-flow-intro-theme';
  const valid = value => value === 'dark' || value === 'light';
  function read() {
    const value = new URL(location.href).searchParams.get('theme');
    if (valid(value)) return value;
    try {
      const saved = localStorage.getItem(storageKey);
      if (valid(saved)) return saved;
    } catch { /* Theme switching still works when storage is unavailable. */ }
    return 'light';
  }
  window.OwlIntroTheme = {read, set: setTheme};
  document.body.dataset.theme = read();
  document.documentElement.dataset.theme = read();

  let toggle;
  let fallbackControls;
  const pickerIds = {intro: 'intro-version-picker', connections: 'connections-version-picker', customize: 'customize-version-picker', appearance: 'appearance-version-picker', personality: 'personality-version-picker', ready: 'ready-version-picker', chat: 'chat-version-picker', '00': 'pet-version-picker'};
  function setTheme(next) {
    if (!valid(next)) return;
    const url = new URL(location.href);
    if (!valid(url.searchParams.get('theme'))) {
      url.searchParams.set('theme', read());
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    if (url.searchParams.get('theme') !== next) {
      url.searchParams.set('theme', next);
      history.pushState(history.state, '', url.pathname + url.search + url.hash);
    }
    try { localStorage.setItem(storageKey, next); } catch { /* URL retains the selection. */ }
    sync();
  }
  const frames = new WeakSet();
  const icons = {
    light: '<circle cx="10" cy="10" r="3.5"/><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4"/>',
    dark: '<path d="M17.6 11.5A7.8 7.8 0 0 1 8.5 2.4a7.8 7.8 0 1 0 9.1 9.1Z"/>',
  };
  function sendTheme(frame) {
    const theme = read();
    frame.contentWindow?.postMessage({type: 'owl-intro-preview:theme', theme}, location.origin);
  }
  function sync() {
    const theme = read();
    document.body.dataset.theme = theme;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#17191d' : '#ffffff');
    const step = document.body.dataset.flowStep || 'intro';
    let picker = document.getElementById(pickerIds[step]);
    if (!picker) {
      if (!fallbackControls) {
        fallbackControls = document.createElement('nav');
        fallbackControls.id = 'onboarding-theme-controls';
        fallbackControls.setAttribute('aria-label', 'Onboarding appearance');
        document.body.append(fallbackControls);
      }
      picker = fallbackControls;
    }
    if (fallbackControls) fallbackControls.hidden = picker !== fallbackControls;
    picker.classList.add('flow-theme-controls');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.id = 'intro-theme-toggle';
      toggle.type = 'button';
      toggle.className = 'intro-theme-toggle';
      toggle.addEventListener('click', () => setTheme(read() === 'dark' ? 'light' : 'dark'));
    }
    if (toggle.parentElement !== picker) picker.append(toggle);
    if (toggle) {
      toggle.hidden = false;
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
      toggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
      toggle.title = toggle.getAttribute('aria-label');
      toggle.innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[theme]}</svg>`;
    }
    document.querySelectorAll('.owl-profile-theme-options button').forEach(button => {
      const choice = button.getAttribute('aria-label') === 'Light theme' ? 'light'
        : button.getAttribute('aria-label') === 'Dark theme' ? 'dark' : null;
      button.classList.toggle('is-selected', choice === theme);
      button.setAttribute('aria-pressed', String(choice === theme));
      if (!choice || button.dataset.flowThemeBound) return;
      button.disabled = false;
      button.removeAttribute('aria-disabled');
      button.dataset.flowThemeBound = 'true';
      button.addEventListener('click', () => setTheme(choice));
    });
    document.querySelectorAll('[data-intro-interface-frame]').forEach(frame => {
      if (!frames.has(frame)) {
        frames.add(frame);
        frame.addEventListener('load', () => sendTheme(frame));
      }
      sendTheme(frame);
    });
    document.querySelectorAll('[data-intro-workflow-image]').forEach(image => {
      const mobile = image.closest('.owl-intro-mobile-content');
      const file = theme === 'dark' ? 'task-workflow-dark.svg' : 'task-workflow-blue.svg';
      const src = `assets/claude-style/${file}?v=tighter-task-text-8${mobile ? '#mobile' : ''}`;
      const attribute = image.tagName === 'OBJECT' ? 'data' : 'src';
      if (image.getAttribute(attribute) !== src) image.setAttribute(attribute, src);
    });
    const next = new URL(location.href);
    next.searchParams.set('step', 'connections');
    document.querySelectorAll('#intro-onboarding a[data-intro-continue]').forEach(link => {
      link.href = next.pathname + next.search + next.hash;
    });
    // Keep normal clicks, copied links, and opening a step in another tab consistent.
    document.querySelectorAll('a[href]').forEach(link => {
      if (link.getAttribute('href').startsWith('#')) return;
      const destination = new URL(link.href, location.href);
      const isFlowLink = destination.pathname === location.pathname
        || destination.pathname.endsWith('/connect-your-apps/v3/')
        || destination.pathname.endsWith('/onboarding-loading/');
      if (destination.origin !== location.origin || !isFlowLink) return;
      destination.searchParams.set('theme', theme);
      link.href = destination.pathname + destination.search + destination.hash;
    });
    window.dispatchEvent(new CustomEvent('owl-theme:change', {detail: {theme}}));
  }
  ['popstate', 'owl-intro:version-change', 'owl-intro:screen-change', 'owl-flow:change'].forEach(event => {
    window.addEventListener(event, () => queueMicrotask(sync));
  });
  document.addEventListener('DOMContentLoaded', sync, {once: true});
})();
