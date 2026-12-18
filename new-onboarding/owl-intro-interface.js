(() => {
  'use strict';
  /* INTERFACE STORYBOARD
   * Mount: introduce Owl above the native chat and its blue profile avatar.
   * Ready: reveal saved context, priorities, and the recommended routine
   * with the native V5 typing, bubble entrance, and scrolling sequence.
   * Pause/leave: suspend the source conversation's own clock.
   * Replay: reset the entire conversation, including its automatic drafts.
   */
  const VERSION = 'interface';
  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens[VERSION] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-interface-content">
      <h1 id="intro-title" tabindex="-1">AI Teammate Owl</h1>
      <p class="owl-intro-description">Works across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively keep you informed about what matters most.</p>
      <figure class="owl-intro-interface-scene" aria-label="An animated Owl chat with a blue profile avatar: saved context, Sales domain questions, working progress, and a Morning brief routine.">
        <div class="owl-intro-interface-window">
          <iframe data-intro-interface-frame src="../lean-out-ui/v5/?introPreview=1&amp;previewVersion=explicit-motion-21" title="Owl chat animation preview" tabindex="-1" aria-hidden="true" inert></iframe>
        </div>
      </figure>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=interface&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, control;
  let ready = false;
  let active = true;
  let paused = true;
  let userPaused = reducedMotion.matches;
  let pendingMount = false;
  const isClaudeStyle = () => document.body.dataset.introVersion === 'claude-style';
  const icons = {
    pause:'<path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    play:'<path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/>',
    replay:'<path d="M2 4a4 4 0 1 1-.2 3M2 1.5V4h2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  function send(action) {
    const command = {type:'owl-intro-preview:command', action};
    if (isClaudeStyle() && ['pause', 'resume', 'replay'].includes(action)) {
      command.allowMotion = window.OwlIntroPlayback?.allowsMotion() === true;
    }
    frame?.contentWindow?.postMessage(command, location.origin);
  }
  function updateControl() {
    if (!control) return;
    const action = !active ? 'Replay' : paused ? 'Play' : 'Pause';
    control.disabled = !ready;
    control.setAttribute('aria-label', `${action} chat animation`);
    control.title = `${action} chat animation`;
    control.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true">${icons[action.toLowerCase()]}</svg>`;
    control.hidden = document.body.dataset.flowStep !== 'intro';
  }
  function syncPlayback() {
    if (!frame || !ready) return;
    const requestedPause = isClaudeStyle()
      ? (window.OwlIntroPlayback?.isPaused() ?? reducedMotion.matches)
      : userPaused;
    const shouldPause = requestedPause || document.hidden || document.body.dataset.flowStep !== 'intro';
    send(shouldPause ? 'pause' : 'resume');
    updateControl();
  }
  function mount() {
    const next = document.querySelector('[data-intro-interface-frame]');
    const controls = document.querySelector('#intro-version-picker');
    // Flow routing may run before the deferred version picker is mounted.
    if (next && !isClaudeStyle() && !controls) return;
    if (next !== frame) {
      send('pause');
      control?.remove();
      control = null;
      frame = next;
      ready = false;
      active = true;
      paused = true;
      userPaused = reducedMotion.matches;
      if (frame) {
        if (!isClaudeStyle()) {
          control = document.createElement('button');
          control.type = 'button';
          control.className = 'owl-intro-animation-control owl-intro-interface-control';
          control.setAttribute('data-interface-toggle', '');
          controls.prepend(control);
          control.addEventListener('click', () => {
            if (!active) { userPaused = false; send('replay'); }
            else { userPaused = !paused; syncPlayback(); }
          });
        }
        frame.addEventListener('load', () => send('state'), {once:true});
        send('state');
      }
    }
    updateControl();
    syncPlayback();
  }
  function afterRender() {
    if (pendingMount) return;
    pendingMount = true;
    queueMicrotask(() => { pendingMount = false; mount(); });
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow) return;
    const message = event.data;
    if (!message || !['owl-intro-preview:ready', 'owl-intro-preview:state'].includes(message.type)) return;
    const firstReady = !ready;
    ready = true;
    active = message.active;
    paused = message.paused;
    updateControl();
    if (firstReady) syncPlayback();
  });
  window.addEventListener('owl-intro:version-change', afterRender);
  window.addEventListener('owl-intro:screen-change', afterRender);
  window.addEventListener('owl-flow:change', afterRender);
  window.addEventListener('popstate', afterRender);
  window.addEventListener('owl-intro:playback-change', event => {
    if (!isClaudeStyle()) return;
    if (ready && !active && event.detail?.paused === false && !document.hidden && document.body.dataset.flowStep === 'intro') {
      send('replay');
    } else syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', () => { userPaused = reducedMotion.matches; syncPlayback(); });
  document.addEventListener('DOMContentLoaded', afterRender, {once:true});
})();
