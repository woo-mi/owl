(() => {
  'use strict';
  const screens = {v1:window.OwlPersonalityV1, v2:window.OwlPersonalityV2, v3:window.OwlPersonalityV3};
  const versions = Object.keys(screens);
  const normalizeVersion = version => versions.includes(version) ? version : 'v3';
  const readVersion = () => normalizeVersion(new URL(location.href).searchParams.get('personalityVersion'));
  let selected = readVersion();
  let identity = {};
  let opened = false;

  function syncStyles() {
    document.body.dataset.personalityVersion = selected;
    Object.keys(screens).forEach(version => {
      document.getElementById(`personality-style-${version}`).disabled = version !== selected;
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
  function open(details = {}) {
    identity = {...identity, ...details};
    activate(readVersion());
    opened = true;
    screens[selected].open(identity);
  }
  function setVersion(version) {
    if (activate(version) && opened && document.body.dataset.flowStep === 'personality') {
      screens[selected].open(identity);
    }
  }

  window.OwlPersonality = Object.freeze({open, snapshot:() => screens[selected].snapshot()});
  window.addEventListener('owl-personality:version-change', () => setVersion(readVersion()));
  window.addEventListener('popstate', () => setVersion(readVersion()));
  syncStyles();
})();
