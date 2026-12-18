(() => {
  'use strict';
  const assetBase = new URL('assets/claude-style/', document.currentScript.src);
  const valid = value => value === 'mobile' || value === 'desktop';
  const read = () => {
    const value = new URL(location.href).searchParams.get('introDevice');
    return valid(value) ? value : matchMedia('(max-width: 700px)').matches ? 'mobile' : 'desktop';
  };
  window.OwlOnboardingDevice = {read, set: select};
  document.body.dataset.introDevice = read();
  let preview, canvas, main, controls, fallback, themeToggle, previousStep;

  function measure() {
    const native = innerWidth <= 480;
    const viewportHeight = native ? (window.visualViewport?.height || innerHeight) : innerHeight;
    const width = native ? innerWidth : 430;
    const height = native ? Math.max(240, viewportHeight - 56) : 935;
    const scale = native ? 1 : Math.min(1, Math.max(.35, (innerHeight - 96) / 935), (innerWidth - 48) / 430);
    const values = {'width': `${width}px`, 'height': `${height}px`, 'scale': scale,
      'visible-width': `${width * scale}px`, 'visible-height': `${height * scale}px`};
    for (const [key, value] of Object.entries(values)) document.documentElement.style.setProperty(`--onboarding-mobile-${key}`, value);
  }

  function mount() {
    main = document.querySelector('#main, #onboarding-main');
    if (!main) return;
    preview = document.createElement('div');
    preview.className = 'onboarding-mobile-preview';
    canvas = document.createElement('div');
    canvas.className = 'onboarding-mobile-canvas';
    const status = document.createElement('div');
    status.className = 'onboarding-mobile-status';
    status.setAttribute('aria-hidden', 'true');
    status.innerHTML = `<span>9:41</span><img src="${new URL('mobile-status-icons.svg', assetBase)}" alt="">`;
    const home = document.createElement('div');
    home.className = 'onboarding-mobile-home';
    home.setAttribute('aria-hidden', 'true');
    main.before(preview);
    preview.append(canvas);
    canvas.append(status, main, home);
    controls = document.createElement('div');
    controls.className = 'onboarding-device-picker';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Prototype device');
    controls.innerHTML = '<button type="button" data-device="desktop">Desktop</button><button type="button" data-device="mobile">Mobile</button>';
    controls.querySelectorAll('button').forEach(button => button.addEventListener('click', () => select(button.dataset.device)));
    sync();
  }

  function select(device) {
    if (!valid(device) || read() === device) return;
    const url = new URL(location.href);
    // Record the automatic starting device so Back restores it faithfully.
    if (!valid(url.searchParams.get('introDevice'))) {
      url.searchParams.set('introDevice', read());
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    url.searchParams.set('introDevice', device);
    history.pushState(history.state, '', url.pathname + url.search + url.hash);
    sync();
    window.dispatchEvent(new CustomEvent('owl-intro:version-change', {detail: {device}}));
    window.dispatchEvent(new CustomEvent('owl-device:change', {detail: {device}}));
  }

  function sync() {
    const device = read();
    const changed = document.body.dataset.introDevice !== device;
    document.body.dataset.introDevice = device;
    if (changed) window.dispatchEvent(new CustomEvent('owl-device:change', {detail: {device}}));
    measure();
    if (!controls) return;
    const step = document.body.dataset.flowStep || 'loading';
    if (previousStep !== step) {
      main.scrollTop = 0;
      previousStep = step;
    }
    const theme = document.querySelector('#intro-theme-toggle');
    let toolbar = theme?.parentElement;
    if (!toolbar || toolbar.hidden) {
      toolbar = [...document.querySelectorAll('nav[id$="version-picker"], #onboarding-version-picker')].find(node => !node.hidden && getComputedStyle(node).display !== 'none');
    }
    if (!toolbar) {
      if (!fallback) {
        fallback = document.createElement('nav');
        fallback.id = 'onboarding-device-controls';
        fallback.setAttribute('aria-label', 'Prototype controls');
        document.body.append(fallback);
      }
      toolbar = fallback;
    }
    if (fallback) fallback.hidden = toolbar !== fallback;
    toolbar.classList.add('onboarding-prototype-controls');
    if (controls.parentElement !== toolbar) toolbar.prepend(controls);
    if (!theme && window.OwlFlowTheme) {
      if (!themeToggle) {
        themeToggle = document.createElement('button');
        themeToggle.id = 'onboarding-theme-toggle';
        themeToggle.className = 'onboarding-mobile-theme-toggle';
        themeToggle.type = 'button';
        themeToggle.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M17.6 11.5A7.8 7.8 0 0 1 8.5 2.4a7.8 7.8 0 1 0 9.1 9.1Z"/></svg>';
        themeToggle.addEventListener('click', () => { window.OwlFlowTheme.set(window.OwlFlowTheme.read() === 'dark' ? 'light' : 'dark'); sync(); });
      }
      if (themeToggle.parentElement !== toolbar) toolbar.append(themeToggle);
      const dark = window.OwlFlowTheme.read() === 'dark';
      themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
      themeToggle.setAttribute('aria-pressed', String(dark));
    }
    controls.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.device === device)));
    document.querySelectorAll('a[href]').forEach(link => {
      if (link.getAttribute('href').startsWith('#')) return;
      const destination = new URL(link.href, location.href);
      if (destination.origin !== location.origin || !/(?:new-onboarding|onboarding-loading|connect-your-apps\/v3)\/$/.test(destination.pathname)) return;
      destination.searchParams.set('introDevice', device);
      link.href = destination.pathname + destination.search + destination.hash;
    });
  }
  // Route and theme controllers finish their updates before we move the shared toggle.
  const schedule = () => queueMicrotask(() => queueMicrotask(sync));
  ['popstate', 'owl-flow:change', 'owl-theme:change', 'owl-intro:version-change', 'owl-intro:screen-change'].forEach(event => window.addEventListener(event, schedule));
  window.addEventListener('resize', () => {
    const changed = document.body.dataset.introDevice !== read();
    sync();
    if (changed) window.dispatchEvent(new CustomEvent('owl-intro:version-change'));
  });
  window.visualViewport?.addEventListener('resize', measure);
  document.addEventListener('DOMContentLoaded', () => { mount(); setTimeout(sync, 0); }, {once: true});
})();
