(() => {
  'use strict';
  const view = document.querySelector('#intro-onboarding');
  const screens = {v1:view.innerHTML, ...window.OwlIntroScreens};
  const versions = Object.keys(screens);
  const readVersion = () => {
    const version = new URL(location.href).searchParams.get('introVersion');
    return versions.includes(version) ? version : 'claude-style';
  };
  let selected;
  let selectedMarkup;

  function render(event) {
    const version = readVersion();
    const markup = window.OwlIntroRenderers?.[version]?.() ?? screens[version];
    const changed = version !== selected || markup !== selectedMarkup;
    if (changed) {
      window.dispatchEvent(new CustomEvent('owl-intro:before-render', {detail: {version}}));
      // Keep the section stable so the flow's delegated Continue handler survives.
      view.innerHTML = markup;
      selected = version;
      selectedMarkup = markup;
      view.dataset.introVersion = version;
      document.body.dataset.introVersion = version;
    }
    const next = new URL(location.href);
    next.searchParams.set('step', 'connections');
    view.querySelectorAll('a[data-intro-continue]').forEach(link => {
      link.href = next.pathname + next.search + next.hash;
    });
    if (changed && !view.hidden && (event?.type === 'owl-intro:screen-change' || event?.type === 'popstate')) {
      view.querySelector('#intro-title')?.focus({preventScroll: true});
      if (event.type === 'owl-intro:screen-change') window.scrollTo({top: 0, behavior: 'instant'});
    }
  }

  window.addEventListener('owl-intro:version-change', render);
  window.addEventListener('owl-intro:screen-change', render);
  window.addEventListener('popstate', render);
  render();
})();
