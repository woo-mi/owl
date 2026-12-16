(() => {
  'use strict';
  const embedded = new URLSearchParams(location.search).get('preview') === '1';
  const devices = ['desktop', '390', '360', '430'];
  const normalizeDevice = value => devices.includes(value) ? value : 'desktop';
  const normalizeTheme = value => value === 'dark' ? 'dark' : 'light';

  function applyTheme(value) {
    const theme = normalizeTheme(value);
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#151517' : '#ffffff');
  }
  applyTheme(new URLSearchParams(location.search).get('theme'));
  window.goalPreview = { setTheme: applyTheme };
  if (embedded) {
    document.documentElement.classList.add('goal-preview-embedded');
    return;
  }
  document.documentElement.classList.add('goal-preview-host');

  function start() {
    const api = window.goalPrototype;
    const versionControl = document.getElementById('goal-version-control');
    if (!api || !versionControl) return;
    let device = normalizeDevice(new URLSearchParams(location.search).get('device'));
    let theme = normalizeTheme(new URLSearchParams(location.search).get('theme'));
    const toolbar = document.createElement('div');
    toolbar.id = 'goal-preview-toolbar';
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Prototype preview controls');
    toolbar.innerHTML = `<label class="goal-preview-select"><span aria-hidden="true">View:</span><select id="goal-preview-device" aria-label="Preview size"><option value="desktop">Desktop</option><option value="390">Mobile 390</option><option value="360">Mobile 360</option><option value="430">Mobile 430</option></select></label><label class="goal-preview-select"><span aria-hidden="true">Theme:</span><select id="goal-preview-theme" aria-label="Theme"><option value="light">Light</option><option value="dark">Dark</option></select></label>`;
    toolbar.append(versionControl);
    const stage = document.createElement('div');
    stage.id = 'goal-preview-stage';
    const frameBox = document.createElement('div');
    frameBox.className = 'goal-preview-frame-box';
    const frame = document.createElement('iframe');
    frame.id = 'goal-preview-frame';
    frame.title = 'Owl Goals prototype';
    frameBox.append(frame);
    stage.append(frameBox);
    document.body.append(stage, toolbar);
    document.querySelectorAll('body > .prototype-sidebar, body > .workspace, body > .skip-link').forEach(element => { element.inert = true; });
    const deviceSelect = toolbar.querySelector('#goal-preview-device');
    const themeSelect = toolbar.querySelector('#goal-preview-theme');

    function updateUrl() {
      const url = new URL(location.href);
      url.searchParams.set('device', device);
      url.searchParams.set('theme', theme);
      url.searchParams.set('v', api.getVersion());
      history.replaceState(null, '', url);
    }
    function layout() {
      const mobile = device !== 'desktop';
      stage.dataset.device = mobile ? 'mobile' : 'desktop';
      const bottom = mobile ? toolbar.getBoundingClientRect().height + 32 : 0;
      const availableHeight = Math.max(1, innerHeight - bottom - (mobile ? 24 : 0));
      const width = mobile ? Number(device) : innerWidth;
      const height = mobile ? Math.round(width * 844 / 390) : innerHeight;
      const scale = mobile ? Math.min(1, Math.max(1, innerWidth - 24) / width, availableHeight / height) : 1;
      stage.style.paddingBottom = `${bottom}px`;
      frameBox.style.width = `${width * scale}px`;
      frameBox.style.height = `${height * scale}px`;
      frame.style.width = `${width}px`;
      frame.style.height = `${height}px`;
      frame.style.transform = `scale(${scale})`;
      frame.title = mobile ? `Owl Goals at ${device}px mobile width` : 'Owl Goals desktop preview';
    }
    function syncControls(updateHistory = true) {
      deviceSelect.value = device;
      themeSelect.value = theme;
      applyTheme(theme);
      frame.contentWindow?.goalPreview?.setTheme(theme);
      layout();
      if (updateHistory) updateUrl();
    }
    deviceSelect.addEventListener('change', () => { device = normalizeDevice(deviceSelect.value); syncControls(); });
    themeSelect.addEventListener('change', () => { theme = normalizeTheme(themeSelect.value); syncControls(); });
    window.addEventListener('resize', layout);
    new ResizeObserver(layout).observe(toolbar);
    window.addEventListener('goal-version-change', () => {
      const childApi = frame.contentWindow?.goalPrototype;
      if (childApi && childApi.getVersion() !== api.getVersion()) childApi.setVersion(api.getVersion());
      const url = new URL(location.href);
      url.searchParams.set('v', api.getVersion());
      history.replaceState(null, '', url);
    });
    window.addEventListener('popstate', () => {
      const params = new URLSearchParams(location.search);
      device = normalizeDevice(params.get('device'));
      theme = normalizeTheme(params.get('theme'));
      syncControls(false);
    });
    frame.addEventListener('load', () => {
      const child = frame.contentWindow;
      child.goalPreview?.setTheme(theme);
      if (child.goalPrototype && child.goalPrototype.getVersion() !== api.getVersion()) child.goalPrototype.setVersion(api.getVersion());
      child.addEventListener('goal-version-change', event => {
        const version = event.detail?.version;
        if (version && api.getVersion() !== version) api.setVersion(version);
      });
    });
    const source = new URL(location.href);
    // Each preview load gets current HTML instead of a cached document with old asset URLs.
    source.searchParams.set('previewRevision', Date.now().toString(36));
    source.searchParams.set('preview', '1');
    source.searchParams.delete('device');
    source.searchParams.set('theme', theme);
    source.searchParams.set('v', api.getVersion());
    source.hash = '';
    frame.src = source.href;
    syncControls(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
