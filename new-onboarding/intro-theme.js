(() => {
  'use strict';
  const storageKey = 'owl-intro-theme';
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
  window.OwlIntroTheme = {read};
  document.body.dataset.theme = read();

  let toggle;
  const frames = new WeakSet();
  const icons = {
    light: '<circle cx="10" cy="10" r="3.5"/><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4"/>',
    dark: '<path d="M17.6 11.5A7.8 7.8 0 0 1 8.5 2.4a7.8 7.8 0 1 0 9.1 9.1Z"/>',
  };
  function sendTheme(frame) {
    const theme = document.body.dataset.introVersion === 'claude-style' ? read() : 'light';
    frame.contentWindow?.postMessage({type: 'owl-intro-preview:theme', theme}, location.origin);
  }
  function sync() {
    const theme = read();
    document.body.dataset.theme = theme;
    const picker = document.querySelector('#intro-version-picker');
    if (picker && !toggle) {
      toggle = document.createElement('button');
      toggle.id = 'intro-theme-toggle';
      toggle.type = 'button';
      toggle.className = 'intro-theme-toggle';
      picker.append(toggle);
      toggle.addEventListener('click', () => {
        const current = read();
        const next = current === 'dark' ? 'light' : 'dark';
        const url = new URL(location.href);
        if (!valid(url.searchParams.get('theme'))) {
          url.searchParams.set('theme', current);
          history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        }
        url.searchParams.set('theme', next);
        history.pushState(history.state, '', url.pathname + url.search + url.hash);
        try { localStorage.setItem(storageKey, next); } catch { /* URL retains the selection. */ }
        sync();
      });
    }
    if (toggle) {
      toggle.hidden = document.body.dataset.introVersion !== 'claude-style';
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
      toggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
      toggle.title = toggle.getAttribute('aria-label');
      toggle.innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[theme]}</svg>`;
    }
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
      const src = `assets/claude-style/${file}?v=workflow-theme-3${mobile ? '#mobile' : ''}`;
      if (image.getAttribute('src') !== src) image.src = src;
    });
    const next = new URL(location.href);
    next.searchParams.set('step', 'connections');
    document.querySelectorAll('#intro-onboarding a[data-intro-continue]').forEach(link => {
      link.href = next.pathname + next.search + next.hash;
    });
  }
  ['popstate', 'owl-intro:version-change', 'owl-intro:screen-change', 'owl-flow:change'].forEach(event => {
    window.addEventListener(event, () => queueMicrotask(sync));
  });
  document.addEventListener('DOMContentLoaded', sync, {once: true});
})();
