(() => {
  'use strict';
  /* INTERFACE STORYBOARD
   * Mount: the yellow Owl sits above the native chat preview.
   * Ready: play the V5 welcome, automatic draft, progress, and replies.
   * Pause/leave: suspend the source conversation's own clock.
   * Replay: reset the entire conversation, including its automatic drafts.
   */
  const VERSION = 'interface';
  const artwork = window.Owl3DArtwork.render(
    {head:'round', eyes:'solid', goggles:'classic', horns:'none'},
    '#D6C54D', {preserveBodySize:true}
  );
  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens[VERSION] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-interface-content">
      <figure class="owl-intro-interface-scene" aria-label="A yellow Owl above an animated preview of its chat: composing a question, checking sources, and replying.">
        <div class="owl-intro-interface-owl" aria-hidden="true">${artwork}</div>
        <div class="owl-intro-interface-window">
          <iframe data-intro-interface-frame src="../lean-out-ui/v5/?introPreview=1" title="Owl chat animation preview" tabindex="-1" aria-hidden="true" inert></iframe>
        </div>
      </figure>
      <h1 id="intro-title" tabindex="-1">AI Teammate Owl</h1>
      <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively stay on top of everything that matters to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=interface&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, control;
  let ready = false;
  let active = true;
  let paused = true;
  let userPaused = reducedMotion.matches;
  let pendingMount = false;
  const icons = {
    pause:'<path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    play:'<path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/>',
    replay:'<path d="M2 4a4 4 0 1 1-.2 3M2 1.5V4h2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  function send(action) {
    frame?.contentWindow?.postMessage({type:'owl-intro-preview:command', action}, location.origin);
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
    const shouldPause = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    send(shouldPause ? 'pause' : 'resume');
    updateControl();
  }
  function mount() {
    const next = document.querySelector('[data-intro-interface-frame]');
    const controls = document.querySelector('#intro-version-picker');
    // Flow routing may run before the deferred version picker is mounted.
    if (next && !controls) return;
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
        control = document.createElement('button');
        control.type = 'button';
        control.className = 'owl-intro-animation-control owl-intro-interface-control';
        control.setAttribute('data-interface-toggle', '');
        controls.prepend(control);
        control.addEventListener('click', () => {
          if (!active) { userPaused = false; send('replay'); }
          else { userPaused = !paused; syncPlayback(); }
        });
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
  window.addEventListener('owl-flow:change', afterRender);
  window.addEventListener('popstate', afterRender);
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', () => { userPaused = reducedMotion.matches; syncPlayback(); });
  document.addEventListener('DOMContentLoaded', afterRender, {once:true});
})();
