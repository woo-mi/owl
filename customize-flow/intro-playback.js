(() => {
  'use strict';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches;
  let allowMotion = !reducedMotion.matches;
  let control;
  let pending = false;
  const boundArtwork = new WeakSet();
  const icons = {
    play: '<path d="m5 3 8 5-8 5Z" fill="currentColor"/>',
    pause: '<path d="M5 3v10M11 3v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };

  function setPaused(value) {
    paused = Boolean(value);
    if (!paused) allowMotion = true;
    sync();
    window.dispatchEvent(new CustomEvent('owl-intro:playback-change', {detail:{paused}}));
  }
  window.OwlIntroPlayback = {
    isPaused: () => paused,
    allowsMotion: () => allowMotion,
    setPaused,
  };

  function syncArtwork(artwork) {
    if (!artwork.isConnected) return;
    const svg = artwork.contentDocument?.documentElement;
    if (svg?.localName !== 'svg') return;
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.backgroundColor = document.body.dataset.theme === 'dark' ? '#17191d' : '#fff';
    svg.toggleAttribute('data-playback-allow-motion', allowMotion);
    const suspend = paused || document.hidden || document.body.dataset.flowStep !== 'intro';
    artwork.contentDocument.getAnimations().forEach(animation => {
      if (suspend && animation.playState !== 'paused') animation.pause();
      else if (!suspend && animation.playState === 'paused') animation.play();
    });
  }

  function sync() {
    const picker = document.getElementById('intro-version-picker');
    if (picker && !control) {
      control = document.createElement('button');
      control.type = 'button';
      control.className = 'intro-playback-toggle';
      control.setAttribute('data-intro-playback-toggle', '');
      control.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"></svg><span></span>';
      control.addEventListener('click', () => setPaused(!paused));
      picker.prepend(control);
    }
    if (control) {
      control.hidden = document.body.dataset.introVersion !== 'claude-style' || document.body.dataset.flowStep !== 'intro';
      const action = paused ? 'Play' : 'Pause';
      control.setAttribute('aria-label', `${action} animation`);
      control.title = `${action} animation`;
      control.dataset.paused = String(paused);
      control.querySelector('svg').innerHTML = icons[action.toLowerCase()];
      control.querySelector('span').textContent = action;
    }
    document.querySelectorAll('object[data-intro-workflow-image]').forEach(artwork => {
      if (!boundArtwork.has(artwork)) {
        boundArtwork.add(artwork);
        artwork.addEventListener('load', () => syncArtwork(artwork));
      }
      syncArtwork(artwork);
    });
  }

  function afterRender() {
    if (pending) return;
    pending = true;
    queueMicrotask(() => { pending = false; sync(); });
  }
  ['owl-intro:version-change', 'owl-intro:screen-change', 'owl-flow:change', 'owl-theme:change', 'popstate'].forEach(event => {
    window.addEventListener(event, afterRender);
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('DOMContentLoaded', sync, {once:true});
  reducedMotion.addEventListener('change', () => {
    allowMotion = !reducedMotion.matches;
    setPaused(reducedMotion.matches);
  });
})();
