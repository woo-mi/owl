/*
 * APP-OPENING STORYBOARD — matched to full-v2.mp4 around 13 seconds
 *
 *    0ms   acknowledge the link click; prepare the native app view
 *  300ms   chat → full-page CRO Cockpit crossfade begins; app story starts
 *  900ms   app is fully visible, matching full-v2.mp4 at 13.5 seconds
 *  Back    app → original conversation crossfade (240ms)
 */
(() => {
  'use strict';

  const TIMING = { openingFeedback: 300, enter: 600, exit: 240 };
  const MOTION = { easing: 'cubic-bezier(0.42, 0, 0.58, 1)' };
  const STAGE = { closed: 0, opening: 1, open: 2, closing: 3 };
  const HISTORY_KEY = 'owlMarketingLiveApp';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dialog, screen, app;
  let stage = STAGE.closed;
  let generation = 0;
  let animation;
  let opener;
  let busyControl;
  let conversationTitle;

  function setBusy(value) {
    if (!busyControl) return;
    if (value) busyControl.setAttribute('aria-busy', 'true');
    else busyControl.removeAttribute('aria-busy');
    const label = busyControl.querySelector('.marketing-forecast-build-content');
    if (label) label.textContent = value ? 'Building…' : 'Build Live app';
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
    dialog.className = 'marketing-app-dialog';
    dialog.setAttribute('aria-labelledby', 'cro-app-title');
    dialog.setAttribute('aria-describedby', 'cro-navigation-help');
    screen = document.createElement('div');
    screen.className = 'marketing-app-screen';
    screen.tabIndex = -1;
    screen.setAttribute('autofocus', '');
    dialog.append(screen);
    const help = document.createElement('p');
    help.id = 'cro-navigation-help';
    help.className = 'marketing-app-sr-only';
    help.textContent = 'Use Escape or your browser Back button to return to the Owl conversation.';
    dialog.append(help);
    document.body.append(dialog);
    app = window.OwlMarketingLiveApp.mount(screen);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      requestClose();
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
    screen.focus({ preventScroll: true });
    await new Promise(resolve => setTimeout(resolve, reducedMotion.matches ? 0 : TIMING.openingFeedback));
    if (turn !== generation) return;
    app.start();
    document.title = 'CRO Cockpit · WisdomAI';
    await fadeTo(1, TIMING.enter);
    if (turn !== generation) return;
    stage = STAGE.open;
    setBusy(false);
    screen.querySelector('#cro-app-title')?.focus({ preventScroll: true });
  }

  async function leave() {
    if (stage === STAGE.closed) return;
    const turn = ++generation;
    stage = STAGE.closing;
    setBusy(false);
    app?.stop();
    if (dialog?.open) await fadeTo(0, TIMING.exit);
    if (turn !== generation) return;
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
  function initialize() {
    prepare();
    if (history.state?.[HISTORY_KEY]) enter();
  }
  if (document.readyState === 'complete') initialize();
  else window.addEventListener('load', initialize, { once: true });

  window.OwlMarketingAppLauncher = Object.freeze({ open });
})();
