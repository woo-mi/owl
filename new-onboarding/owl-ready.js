(() => {
  'use strict';
  const screens = {v1:window.OwlReadyV1, v2:window.OwlReadyV2};
  const normalizeVersion = version => {
    const value = typeof version === 'string' ? version.trim().replace(/,+$/, '') : '';
    return Object.hasOwn(screens, value) ? value : 'v1';
  };
  const readVersion = () => normalizeVersion(new URL(location.href).searchParams.get('readyVersion'));
  let selected = readVersion();
  let details = {};
  let opened = false;

  function syncStyles() {
    document.body.dataset.readyVersion = selected;
    Object.keys(screens).forEach(version => {
      document.getElementById(`ready-style-${version}`).disabled = version !== selected;
    });
  }
  function activate(version) {
    const next = normalizeVersion(version);
    if (next === selected) return false;
    screens[selected].close();
    selected = next;
    syncStyles();
    return true;
  }
  function open(nextDetails = {}) {
    details = {...details, ...nextDetails};
    activate(readVersion());
    opened = true;
    screens[selected].open(details);
  }
  function close() {
    screens[selected].close();
    opened = false;
  }
  function setVersion() {
    if (activate(readVersion()) && selected === 'v1' && opened && new URL(location.href).searchParams.get('step') === 'ready') {
      screens[selected].open(details);
    }
  }

  window.OwlReady = Object.freeze({open, close, version:readVersion, snapshot:() => screens[selected].snapshot()});
  window.addEventListener('owl-ready:version-change', setVersion);
  window.addEventListener('popstate', setVersion);
  syncStyles();
})();
