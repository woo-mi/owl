(() => {
  'use strict';
  const versions = ['v1', 'v2'];
  const readVersion = () => {
    const params = new URL(location.href).searchParams;
    const version = params.get('readyVersion');
    if (versions.includes(version)) return version;
    // Preserve the design used by existing shared links, without a visible selector.
    return params.get('personalityVersion') === 'v2' ? 'v2' : 'v1';
  };
  let selected = readVersion();
  function sync() {
    const next = readVersion();
    if (next !== selected) window.OwlReady.close();
    selected = next;
    document.body.dataset.readyVersion = selected;
  }
  window.addEventListener('popstate', sync);
  window.addEventListener('owl-flow:change', sync);
  sync();
})();
