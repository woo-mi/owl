/*
 * APP-OPENING STORYBOARD — matched to full-v2.mp4 around 13 seconds
 *
 *    0ms   acknowledge the link click; prepare the first app frame
 *  180ms   chat → full-page CRO Cockpit crossfade begins
 *  600ms   app is fully visible; recording continues looping
 *  Back    app → original conversation crossfade (240ms)
 */
(() => {
  'use strict';

  const TIMING = { openingFeedback: 180, enter: 420, exit: 240 };
  const MOTION = { easing: 'cubic-bezier(0.2, 0, 0.2, 1)' };
  const STAGE = { closed: 0, opening: 1, open: 2, closing: 3 };
  const HISTORY_KEY = 'owlMarketingLiveApp';
  const videoUrl = new URL('marketing-assets/owl-marketing.mp4', document.currentScript.src).href;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dialog, screen, video, backButton;
  let stage = STAGE.closed;
  let generation = 0;
  let animation;
  let opener;
  let busyControl;
  let conversationTitle;

  function alignBackButton() {
    if (!dialog?.open || !video.videoWidth) return;
    const box = screen.getBoundingClientRect();
    const scale = Math.min(box.width / video.videoWidth, box.height / video.videoHeight);
    // Replace the back arrow already in the recording with a working app control.
    backButton.style.left = `${(box.width - video.videoWidth * scale) / 2 + 50 * scale - 18}px`;
    backButton.style.top = `${(box.height - video.videoHeight * scale) / 2 + 35 * scale - 18}px`;
  }

  function setBusy(value) {
    if (!busyControl) return;
    if (value) busyControl.setAttribute('aria-busy', 'true');
    else busyControl.removeAttribute('aria-busy');
  }

  async function fadeTo(opacity, duration) {
    const from = getComputedStyle(screen).opacity;
    animation?.cancel();
    screen.style.opacity = from;
    const next = screen.animate([{ opacity: from }, { opacity }], {
      duration: reducedMotion.matches ? 0 : duration,
      easing: MOTION.easing,
      fill: 'forwards'
    });
    animation = next;
    try { await next.finished; } catch (_) { return false; }
    if (animation !== next) return false;
    screen.style.opacity = String(opacity);
    next.cancel();
    animation = null;
    return true;
  }

  function prepare() {
    if (dialog) return;
    dialog = document.createElement('dialog');
    dialog.className = 'marketing-video-dialog';
    dialog.setAttribute('aria-label', 'Forecast Tracker live app');
    dialog.innerHTML = `
      <div class="marketing-video-screen">
        <video class="marketing-video-player" loop muted playsinline preload="auto" disablepictureinpicture disableremoteplayback aria-label="Forecast Tracker app preview"></video>
        <button class="marketing-video-back" type="button" aria-label="Back to Owl" title="Back to Owl" autofocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
        </button>
      </div>`;
    screen = dialog.querySelector('.marketing-video-screen');
    video = dialog.querySelector('video');
    backButton = dialog.querySelector('button');
    video.muted = true;
    video.src = videoUrl;
    video.addEventListener('loadedmetadata', alignBackButton);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      requestClose();
    });
    backButton.addEventListener('click', requestClose);
    document.body.append(dialog);
  }

  function firstFrameReady() {
    if (video.readyState >= 2) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const readyEvents = ['loadeddata', 'canplay', 'seeked', 'playing'];
      function cleanup() {
        readyEvents.forEach(name => video.removeEventListener(name, ready));
        video.removeEventListener('error', failed);
      }
      function ready() {
        if (video.readyState < 2) return;
        cleanup();
        resolve();
      }
      function failed() { cleanup(); reject(new Error('App preview could not load')); }
      readyEvents.forEach(name => video.addEventListener(name, ready));
      video.addEventListener('error', failed, { once: true });
      if (video.error) failed();
    });
  }

  async function enter(trigger) {
    if (stage === STAGE.open || stage === STAGE.opening) return;
    prepare();
    const turn = ++generation;
    stage = STAGE.opening;
    if (trigger instanceof HTMLElement) opener = trigger;
    busyControl = opener?.closest('.marketing-forecast-message')?.querySelector('.marketing-forecast-link, .marketing-forecast-build');
    setBusy(true);
    conversationTitle ||= document.title;
    if (!dialog.open) {
      screen.style.opacity = '0';
      dialog.showModal();
    }
    alignBackButton();
    video.currentTime = 0;
    video.play().catch(() => {});
    try {
      await Promise.all([
        firstFrameReady(),
        new Promise(resolve => setTimeout(resolve, reducedMotion.matches ? 0 : TIMING.openingFeedback))
      ]);
    } catch (_) {
      if (turn === generation) requestClose();
      return;
    }
    if (turn !== generation) return;
    document.title = 'Forecast Tracker · WisdomAI';
    await fadeTo(1, TIMING.enter);
    if (turn !== generation) return;
    stage = STAGE.open;
    setBusy(false);
    backButton.focus({ preventScroll: true });
  }

  async function leave() {
    if (stage === STAGE.closed) return;
    const turn = ++generation;
    stage = STAGE.closing;
    setBusy(false);
    if (dialog?.open) await fadeTo(0, TIMING.exit);
    if (turn !== generation) return;
    video?.pause();
    if (video) video.currentTime = 0;
    dialog?.close();
    stage = STAGE.closed;
    if (conversationTitle) document.title = conversationTitle;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  function requestClose() {
    if (stage === STAGE.closed || stage === STAGE.closing) return;
    stage = STAGE.closing;
    if (history.state?.[HISTORY_KEY]) history.back();
    else leave();
  }

  function open(trigger) {
    if (stage === STAGE.open || stage === STAGE.opening) return;
    if (!history.state?.[HISTORY_KEY]) {
      history.pushState({ ...history.state, [HISTORY_KEY]: true }, '', location.href);
    }
    enter(trigger);
  }

  window.addEventListener('popstate', () => {
    if (history.state?.[HISTORY_KEY]) enter();
    else leave();
  });
  window.addEventListener('resize', alignBackButton);
  function initialize() {
    prepare();
    if (history.state?.[HISTORY_KEY]) enter();
  }
  if (document.readyState === 'complete') initialize();
  else window.addEventListener('load', initialize, { once: true });

  window.OwlMarketingVideo = Object.freeze({ open });
})();
