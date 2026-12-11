(() => {
  'use strict';
  const screens = {v1:window.OwlAppearanceV1, v2:window.OwlAppearanceV2};
  const readVersion = () => new URL(location.href).searchParams.get('appearanceVersion') === 'v2' ? 'v2' : 'v1';
  let selected = readVersion();
  let identity = {};
  let initialAppearance;
  let opened = false;

  function syncStyles() {
    document.body.dataset.appearanceVersion = selected;
    Object.keys(screens).forEach(version => {
      document.getElementById(`appearance-style-${version}`).disabled = version !== selected;
    });
  }
  function activate(version) {
    if (version === selected) return false;
    screens[selected].close();
    selected = version;
    syncStyles();
    return true;
  }
  function open(details = {}) {
    identity = {...identity, ...details};
    activate(readVersion());
    opened = true;
    screens[selected].open(identity);
    initialAppearance = screens[selected].snapshot();
  }
  function setVersion() {
    if (readVersion() === selected) return;
    const draft = screens[selected].snapshot();
    if (draft) identity = draft;
    activate(readVersion());
    if (opened && document.body.dataset.flowStep === 'appearance') {
      screens[selected].open(identity, {initialAppearance});
      window.dispatchEvent(new CustomEvent('owl-appearance:change', {detail:screens[selected].snapshot()}));
    }
  }

  window.OwlAppearance = Object.freeze({open, snapshot:() => screens[selected].snapshot()});
  window.addEventListener('owl-appearance:version-change', setVersion);
  window.addEventListener('popstate', setVersion);
  syncStyles();
})();
