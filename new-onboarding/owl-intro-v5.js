(() => {
  'use strict';
  /* ANIMATION STORYBOARD — a calm 16-second loop
   * Each complete look rests for 2.4 seconds, then crossfades for 800ms:
   * blue rounded + feathers → green round → orange arch + feathers
   * → purple arch → pink round with squared eyes → back to blue.
   * These are the five Owl selections in the original group illustration.
   */
  const TIMING = {transition:800, step:3200};
  const EASING = 'cubic-bezier(.4, 0, .2, 1)';
  const art = window.Owl3DArtwork;
  const LOOKS = [
    {id:'blue', color:'#1E86FC', head:'rounded', eyes:'solid', goggles:'classic', horns:'feathered'},
    {id:'green', color:'#13C16F', head:'round', eyes:'solid', goggles:'classic', horns:'none'},
    {id:'orange', color:'#FE6A10', head:'arch', eyes:'solid', goggles:'classic', horns:'feathered'},
    {id:'purple', color:'#905AFA', head:'arch', eyes:'solid', goggles:'classic', horns:'none'},
    {id:'pink', color:'#FA70AB', head:'round', eyes:'squared', goggles:'cheeky', horns:'none'},
  ];
  const LOOP = TIMING.step * LOOKS.length;
  const renderLook = ({id, color, ...config}) => `<div class="owl-intro-v5-look" data-v5-look="${id}" aria-hidden="true">${art.render(config, color, {preserveBodySize:true})}</div>`;

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens.v5 = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-v5-content">
      <div class="owl-intro-v5-scene">
        <div class="owl-intro-v5-portrait" role="img" aria-label="Five Owl looks: blue with feathers, green round, orange with feathers, purple arch, and pink with squared eyes">
          ${LOOKS.map(renderLook).join('')}
        </div>
        <button class="owl-intro-animation-control owl-intro-v5-control" type="button" data-v5-toggle data-paused="false" aria-label="Pause owl animation" title="Pause animation">
          <svg class="animation-pause-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          <svg class="animation-play-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/></svg>
        </button>
      </div>
      <h1 id="intro-title" tabindex="-1">Introduce AI Teammate Owls</h1>
      <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively stay on top of everything that matters to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v5&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let animations = [];
  let userPaused = reducedMotion.matches;
  let pendingRender = false;

  function frames(index) {
    const frame = (at, opacity) => ({offset:at / LOOP, opacity, easing:EASING});
    if (index === 0) return [
      frame(0, 1),
      frame(TIMING.step - TIMING.transition, 1),
      frame(TIMING.step, 0),
      frame(LOOP - TIMING.transition, 0),
      frame(LOOP, 1),
    ];
    const enter = index * TIMING.step - TIMING.transition;
    const leave = (index + 1) * TIMING.step - TIMING.transition;
    return [
      frame(0, 0),
      frame(enter, 0),
      frame(enter + TIMING.transition, 1),
      frame(leave, 1),
      frame(leave + TIMING.transition, 0),
      ...(leave + TIMING.transition < LOOP ? [frame(LOOP, 0)] : []),
    ];
  }

  function syncPlayback() {
    const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => paused ? animation.pause() : animation.play());
    const toggle = scene?.querySelector('[data-v5-toggle]');
    if (!toggle) return;
    toggle.dataset.paused = String(userPaused);
    toggle.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} owl animation`);
    toggle.title = `${userPaused ? 'Play' : 'Pause'} animation`;
  }

  function mount() {
    const next = document.querySelector('.owl-intro-v5-scene');
    if (next !== scene) {
      animations.forEach(animation => animation.cancel());
      animations = [];
      scene = next;
      userPaused = reducedMotion.matches;
      if (scene) {
        animations = LOOKS.map((look, index) => scene.querySelector(`[data-v5-look="${look.id}"]`).animate(frames(index), {duration:LOOP, iterations:Infinity}));
        const start = document.timeline.currentTime;
        animations.forEach(animation => { animation.startTime = start; });
        scene.querySelector('[data-v5-toggle]').addEventListener('click', () => {
          userPaused = !userPaused;
          syncPlayback();
        });
      }
    }
    syncPlayback();
  }

  function afterRender() {
    if (pendingRender) return;
    pendingRender = true;
    queueMicrotask(() => { pendingRender = false; mount(); });
  }
  window.addEventListener('owl-intro:version-change', afterRender);
  window.addEventListener('owl-flow:change', afterRender);
  window.addEventListener('popstate', afterRender);
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', () => {
    userPaused = reducedMotion.matches;
    if (userPaused) animations.forEach(animation => { animation.currentTime = 0; });
    syncPlayback();
  });
  document.addEventListener('DOMContentLoaded', afterRender, {once:true});
})();
