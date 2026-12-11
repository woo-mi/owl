(() => {
  'use strict';
  /* ANIMATION STORYBOARD — a calm 12.8-second loop
   *     0ms   a plain blue owl rests above V1's introduction copy
   *  2400ms   feathers softly appear (800ms)
   *  5600ms   feathers fade into the Santa hat (800ms)
   *  8800ms   the Santa hat fades into the cowboy hat (800ms)
   * 12000ms   the cowboy hat fades away (800ms), returning to plain
   * The face and body stay stationary and keep the same size throughout.
   */
  const TIMING = {transition:800, step:3200, loop:12800};
  const MOTION = {lift:5, scale:.97, easing:'cubic-bezier(.4, 0, .2, 1)', resting:'translateY(0px) scale(1)'};
  const art = window.Owl3DArtwork;
  const OWL = {head:'round',eyes:'solid',goggles:'classic',horns:'none'};
  const COLOR = '#1E86FC';
  const LOOKS = ['feathered', 'santa', 'cowboy'];
  const render = config => art.render(config, COLOR, {preserveBodySize:true});

  function accessory(type) {
    const holder = document.createElement('div');
    holder.innerHTML = render({...OWL, horns:type, goggles:type === 'feathered' ? 'none' : OWL.goggles});
    const svg = holder.firstElementChild;
    if (type === 'feathered') {
      // Reuse the renderer's masked plush feathers without changing the face.
      const body = svg.querySelector('[data-owl-body]');
      const definitions = body.querySelector('defs');
      const feathers = body.querySelector('[data-owl-part="horns"]');
      body.replaceChildren(definitions, feathers);
    } else {
      const hat = svg.querySelector(`[data-owl-part="${type}-hat"]`);
      svg.replaceChildren(hat);
    }
    return `<div class="owl-intro-v5-look" data-v5-look="${type}" aria-hidden="true">${svg.outerHTML}</div>`;
  }

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens.v5 = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-v5-content">
      <div class="owl-intro-v5-scene">
        <div class="owl-intro-v5-portrait" role="img" aria-label="A blue Owl smoothly changes between plain, feathered, Santa hat, and cowboy hat looks">
          <div class="owl-intro-v5-base" aria-hidden="true">${render(OWL)}</div>
          ${LOOKS.map(accessory).join('')}
        </div>
        <button class="owl-intro-animation-control owl-intro-v5-control" type="button" data-v5-toggle data-paused="false" aria-label="Pause owl head animation" title="Pause animation">
          <svg class="animation-pause-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          <svg class="animation-play-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/></svg>
        </button>
      </div>
      <h1 id="intro-title" tabindex="-1">Introduce AI Teammate Owls</h1>
      <p class="owl-intro-description">We are shipping with wisdom which is overlooking everything that is important to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v5&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let animations = [];
  let userPaused = reducedMotion.matches;
  let pendingRender = false;

  function frames(index) {
    const enter = (index + 1) * TIMING.step - TIMING.transition;
    const leave = (index + 2) * TIMING.step - TIMING.transition;
    const hidden = `translateY(-${MOTION.lift}px) scale(${MOTION.scale})`;
    const frame = (at, opacity, transform) => ({offset:at / TIMING.loop, opacity, transform, easing:MOTION.easing});
    return [
      frame(0, 0, hidden),
      frame(enter, 0, hidden),
      frame(enter + TIMING.transition, 1, MOTION.resting),
      frame(leave, 1, MOTION.resting),
      frame(leave + TIMING.transition, 0, hidden),
      ...(leave + TIMING.transition < TIMING.loop ? [frame(TIMING.loop, 0, hidden)] : []),
    ];
  }

  function syncPlayback() {
    const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => paused ? animation.pause() : animation.play());
    const toggle = scene?.querySelector('[data-v5-toggle]');
    if (!toggle) return;
    toggle.dataset.paused = String(userPaused);
    toggle.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} owl head animation`);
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
        animations = LOOKS.map((look, index) => scene.querySelector(`[data-v5-look="${look}"]`).animate(frames(index), {duration:TIMING.loop, iterations:Infinity}));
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
