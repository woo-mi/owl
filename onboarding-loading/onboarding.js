(() => {
  'use strict';
  const canvas = document.getElementById('onboarding-main');
  const loading = document.getElementById('onboarding-loading');
  const home = document.getElementById('search-home');
  const skip = document.getElementById('skip-onboarding');
  const pause = document.getElementById('pause-onboarding');
  const playbackStatus = document.getElementById('onboarding-playback-status');
  const details = document.getElementById('onboarding-details');
  const progress = document.querySelector('.onboarding-progress');
  const fill = document.querySelector('.onboarding-progress-fill');
  const percentage = document.querySelector('.onboarding-percentage');
  if (!canvas || !loading || !home || !skip || !progress || !fill || !percentage) return;

  function applyCustomizedOwl() {
    const art = window.Owl3DArtwork;
    if (!art) return;
    let appearance;
    const handoff = new URLSearchParams(location.hash.slice(1));
    try {
      const stored = handoff.get('owl') || localStorage.getItem('customize-flow-appearance');
      if (stored) appearance = handoff.has('owl') ? JSON.parse(stored) : window.Enlightened.restoreDesign(JSON.parse(stored));
    } catch {
      // Use the default heart when storage is unavailable.
    }
    if (handoff.has('owl')) {
      handoff.delete('owl');
      history.replaceState(history.state, '', location.pathname + location.search + (handoff.size ? '#' + handoff : ''));
    }
    if (!appearance || typeof appearance !== 'object' || Array.isArray(appearance)) {
      appearance = {studio:window.Enlightened.defaults, color:'#1D1C12'};
    }
    const name = typeof appearance.name === 'string' ? appearance.name.trim().slice(0, 32) : '';
    const color = /^#[0-9a-f]{6}$/i.test(appearance.color) ? appearance.color : art.defaultColor;
    const studio = art.normalize(appearance.studio);
    loading.style.setProperty('--onboarding-progress', color);
    const owl = document.createElement('div');
    owl.className = 'onboarding-owl';
    owl.setAttribute('role', 'img');
    owl.setAttribute('aria-label', name || 'Your customized Owl');
    owl.innerHTML = art.render(studio, color);
    owl.querySelectorAll('image[href^="assets/"]').forEach(image => {
      image.setAttribute('href', new URL('../new-onboarding/' + image.getAttribute('href'), location.href).href);
    });
    loading.querySelector('.onboarding-owl').replaceWith(owl);
    const sidebarIcon = document.querySelector('#sidebar [data-nav="Owls"] .nav-icon');
    if (sidebarIcon) sidebarIcon.innerHTML = owl.innerHTML;
    // Only the loading preview follows the current task. Keep the saved avatar intact.
    if (Number.isInteger(studio.pattern)) {
      details?.addEventListener('loading-activity', ({detail}) => {
        owl.innerHTML = window.Enlightened.render({...studio,eye:detail.eye});
      });
    }
    if (name && sidebarIcon) {
      const sidebarOwl = sidebarIcon.closest('[data-nav="Owls"]');
      sidebarOwl.querySelector('.nav-label').textContent = name;
      sidebarOwl.setAttribute('aria-label',name);
      sidebarOwl.title = name;
    }
    if (name) document.getElementById('onboarding-title').textContent = name;
    try {
      const key = Number.isInteger(studio.pattern) ? 'customize-flow-appearance' : 'new-onboarding-appearance';
      localStorage.setItem(key, JSON.stringify({name, color, studio,designVersion:2}));
      const previous = JSON.parse(sessionStorage.getItem('owl-ready-chat-handoff') || '{}');
      sessionStorage.setItem('owl-ready-chat-handoff', JSON.stringify({...previous,name,color,studio,designVersion:2}));
    } catch {
      // The URL handoff also supports storage-blocked browser sessions.
    }
  }
  applyCustomizedOwl();

  const chatUrl = new URL('../connect-your-apps/v3/?version=connected&step=chat&chatVersion=v3', document.currentScript.src);
  function chatDestination() {
    const destination = new URL(chatUrl);
    const theme = document.body.dataset.theme;
    if (theme === 'dark' || theme === 'light') destination.searchParams.set('theme', theme);
    const requestedDevice = new URL(location.href).searchParams.get('introDevice');
    const device = window.OwlOnboardingDevice?.read() || (['mobile', 'desktop'].includes(requestedDevice)
      ? requestedDevice : window.matchMedia('(max-width: 700px)').matches ? 'mobile' : 'desktop');
    destination.searchParams.set('introDevice', device);
    return destination;
  }
  const durationMs = 20000;
  let elapsedMs = 0;
  let lastFrameTime = null;
  let animationFrame = 0;
  let lastPercentage = -1;
  let manuallyPaused = false;
  const suspendedDetailAnimations = new Set();

  function pauseDetailAnimations() {
    for (const animation of details?.getAnimations?.({subtree: true}) || []) {
      if (animation.playState !== 'running') continue;
      animation.pause();
      suspendedDetailAnimations.add(animation);
    }
  }

  function resumeDetailAnimations() {
    for (const animation of suspendedDetailAnimations) {
      if (animation.playState === 'paused') animation.play();
    }
    suspendedDetailAnimations.clear();
  }

  function renderProgress(value) {
    fill.style.width = `${value}%`;
    window.OnboardingDetails?.render(value);
    const wholePercentage = Math.floor(value);
    if (wholePercentage === lastPercentage) return;
    lastPercentage = wholePercentage;
    percentage.textContent = `${wholePercentage}%`;
    progress.setAttribute('aria-valuenow', String(wholePercentage));
  }

  function animateProgress(now) {
    animationFrame = 0;
    if (manuallyPaused || loading.hidden || document.hidden) return;
    if (lastFrameTime !== null) elapsedMs += Math.max(0, now - lastFrameTime);
    lastFrameTime = now;
    const value = Math.min(elapsedMs / durationMs, 1) * 100;
    renderProgress(value);
    if (value < 100) {
      animationFrame = requestAnimationFrame(animateProgress);
    } else {
      openProductChat();
    }
  }

  function updateAnimationVisibility() {
    loading.classList.toggle('eyes-paused', manuallyPaused || document.hidden || loading.hidden);
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrameTime = null;
    if (!manuallyPaused && !document.hidden && !loading.hidden && elapsedMs < durationMs) {
      resumeDetailAnimations();
      animationFrame = requestAnimationFrame(animateProgress);
    } else {
      pauseDetailAnimations();
    }
  }

  function togglePause() {
    if (loading.hidden || elapsedMs >= durationMs) return;
    manuallyPaused = !manuallyPaused;
    pause.dataset.paused = String(manuallyPaused);
    pause.setAttribute('aria-label', manuallyPaused ? 'Resume loading' : 'Pause loading');
    pause.title = manuallyPaused ? 'Resume loading' : 'Pause loading';
    percentage.textContent = `${lastPercentage}%${manuallyPaused ? ' · Paused' : ''}`;
    if (manuallyPaused) progress.setAttribute('aria-valuetext', `${lastPercentage}%, paused`);
    else progress.removeAttribute('aria-valuetext');
    if (playbackStatus) playbackStatus.textContent = manuallyPaused ? 'Loading paused.' : 'Loading resumed.';
    updateAnimationVisibility();
  }

  function openProductChat() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    document.removeEventListener('visibilitychange', updateAnimationVisibility);
    window.location.replace(chatDestination().href);
  }

  skip.addEventListener('click', openProductChat);
  pause?.addEventListener('click', togglePause);
  document.querySelectorAll('#sidebar [data-nav="New"], #sidebar [data-nav="Chat"], #sidebar [data-nav="Owls"]').forEach(control => {
    if (control.matches('a')) control.href = chatDestination().href;
    control.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openProductChat();
    });
  });
  document.addEventListener('visibilitychange', updateAnimationVisibility);
  renderProgress(0);
  updateAnimationVisibility();
})();
