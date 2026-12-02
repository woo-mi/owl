(() => {
  'use strict';
  const canvas = document.getElementById('onboarding-main');
  const loading = document.getElementById('onboarding-loading');
  const home = document.getElementById('search-home');
  const skip = document.getElementById('skip-onboarding');
  const progress = document.querySelector('.onboarding-progress');
  const fill = document.querySelector('.onboarding-progress-fill');
  const percentage = document.querySelector('.onboarding-percentage');
  if (!canvas || !loading || !home || !skip || !progress || !fill || !percentage) return;

  const durationMs = 30000;
  let elapsedMs = 0;
  let lastFrameTime = null;
  let animationFrame = 0;
  let lastPercentage = -1;

  function renderProgress(value) {
    fill.style.width = `${value}%`;
    const wholePercentage = Math.floor(value);
    if (wholePercentage === lastPercentage) return;
    lastPercentage = wholePercentage;
    percentage.textContent = `${wholePercentage}%`;
    progress.setAttribute('aria-valuenow', String(wholePercentage));
  }

  function animateProgress(now) {
    animationFrame = 0;
    if (loading.hidden || document.hidden) return;
    if (lastFrameTime !== null) elapsedMs += Math.max(0, now - lastFrameTime);
    lastFrameTime = now;
    const value = Math.min(elapsedMs / durationMs, 1) * 100;
    renderProgress(value);
    if (value < 100) animationFrame = requestAnimationFrame(animateProgress);
  }

  function updateAnimationVisibility() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrameTime = null;
    if (!document.hidden && !loading.hidden && elapsedMs < durationMs) {
      animationFrame = requestAnimationFrame(animateProgress);
    }
  }

  function showHome() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    document.removeEventListener('visibilitychange', updateAnimationVisibility);
    loading.hidden = true;
    home.hidden = false;
    canvas.classList.add('is-skipped');
    const greeting = home.querySelector('[data-pencil-name="Personalized greeting"]');
    if (greeting) {
      greeting.tabIndex = -1;
      greeting.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  skip.addEventListener('click', showHome);
  document.querySelector('#sidebar [data-nav="New"]')?.addEventListener('click', showHome);
  document.addEventListener('visibilitychange', updateAnimationVisibility);
  renderProgress(0);
  updateAnimationVisibility();
})();
