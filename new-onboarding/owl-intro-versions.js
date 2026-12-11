(() => {
  'use strict';
  const view = document.querySelector('#intro-onboarding');
  const screens = {v1:view.innerHTML, ...window.OwlIntroScreens};
  const versions = Object.keys(screens);
  const readVersion = () => {
    const version = new URL(location.href).searchParams.get('introVersion');
    return versions.includes(version) ? version : 'v5-text-only-yellow-small';
  };
  let selected;

  function render() {
    const version = readVersion();
    if (version !== selected) {
      // Keep the section stable so the flow's delegated Continue handler survives.
      view.innerHTML = screens[version];
      selected = version;
      view.dataset.introVersion = version;
      document.body.dataset.introVersion = version;
    }
    const next = new URL(location.href);
    next.searchParams.set('step', 'connections');
    view.querySelectorAll('a[data-intro-continue]').forEach(link => {
      link.href = next.pathname + next.search + next.hash;
    });
  }

  window.addEventListener('owl-intro:version-change', render);
  window.addEventListener('popstate', render);
  render();
})();
