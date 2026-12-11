(() => {
  'use strict';
  /* DOTS STORYBOARD — a 14-second, 4:5 introduction
   *    0–1800ms  Meet your Owl: the Silver Owl floats beneath the wordmark.
   * 1800–5400ms  Reveal the proactive-assistant copy; Yellow peeks up.
   * 5400–8600ms  Let the learning message breathe on a clean white canvas.
   * 8600–11400ms Pink and Green peek in around the next four lines.
   * 11400–13800ms Six Owls sweep into the final group: Try Owl on WisdomAI.
   * 13800–14000ms Return softly to the opening pose, ready for the next loop.
   * All movement shares one clock. Pause, visibility, and route changes
   * suspend every track together; reduced motion keeps the opening still.
   */
  const TIMING = Object.freeze({
    loop: 14000,
    lineEntrance: 180,
    lineExit: 220,
    openingExit: 1420,
    proactiveExit: 5200,
    learningExit: 8440,
    helpingExit: 11050,
    finaleExit: 13600,
    openingReturn: 13780,
  });
  const STAGE = Object.freeze({width:440, height:550});
  const MOTION = Object.freeze({
    entrance:'cubic-bezier(.22, 1, .36, 1)',
    drift:'cubic-bezier(.45, 0, .55, 1)',
    sweep:'cubic-bezier(.24, .8, .3, 1)',
  });
  const OWLS = Object.freeze({
    silver:{color:'#B7B9B7', config:{head:'round', eyes:'solid', goggles:'classic', horns:'none'}},
    yellow:{color:'#D6C54D', config:{head:'arch', eyes:'ring', goggles:'classic', horns:'none'}},
    pink:{color:'#E76DD8', config:{head:'rounded', eyes:'solid', goggles:'classic', horns:'none'}},
    green:{color:'#30B178', config:{head:'round', eyes:'ring', goggles:'classic', horns:'none'}},
    blue:{color:'#2B63DC', config:{head:'rounded', eyes:'solid', goggles:'classic', horns:'feathered'}},
    orange:{color:'#D95C30', config:{head:'round', eyes:'solid', goggles:'classic', horns:'none'}},
  });
  const artworkSources = new Set();
  function owl(name, className = '', attribute = '') {
    const {config, color} = OWLS[name];
    const artwork = window.Owl3DArtwork.render(config, color, {preserveBodySize:true})
      .replace('viewBox="0 0 68 68"', 'viewBox="2 3 64 62"');
    for (const match of artwork.matchAll(/href="(assets\/[^"]+)"/g)) artworkSources.add(match[1]);
    return `<div class="owl-dots-owl ${className}" ${attribute}>${artwork}</div>`;
  }
  const lines = (name, text) => `<div class="owl-dots-copy owl-dots-copy-${name}" data-dots-copy="${name}">${text.map(line => `<span>${line}</span>`).join('')}</div>`;
  const cursor = name => `<svg class="owl-dots-cursor owl-dots-cursor-${name}" data-dots-cursor="${name}" viewBox="0 0 24 24" fill="${OWLS[name].color}" aria-hidden="true"><path d="M5 3.5c-.8-.4-1.7.3-1.5 1.2l3 15c.2 1 1.5 1.2 2 .3l3.4-5.8 6.5-.8c1-.1 1.3-1.4.4-1.9L5 3.5Z" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const brand = document.querySelector('.brand-logo')?.innerHTML || '<span class="owl-dots-brand-fallback">WisdomAI</span>';
  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens.dots = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-dots-content">
      <h1 id="intro-title" class="owl-dots-sr-only" tabindex="-1">Meet your Owl</h1>
      <p class="owl-dots-sr-only">A proactive assistant that gets things done your way. They learn what matters to you, and find ways to help before you ask. Try Owl on WisdomAI.</p>
      <div class="owl-dots-stage" data-dots-scene aria-hidden="true">
        <div class="owl-dots-canvas">
          <div class="owl-dots-brand" data-dots-brand>${brand}</div>
          ${lines('opening', ['Meet', 'your Owl'])}
          ${lines('proactive', ['A proactive', 'assistant', 'that gets', 'things done', 'your way.'])}
          ${lines('learning', ['They learn', 'what matters', 'to you,'])}
          ${lines('helping', ['and find', 'ways to help', 'before', 'you ask.'])}
          ${lines('finale', ['Try Owl on', 'WisdomAI'])}
          ${owl('silver', 'owl-dots-opening-owl', 'data-dots-opening-owl')}
          ${owl('yellow', 'owl-dots-yellow', 'data-dots-yellow')}
          ${owl('pink', 'owl-dots-pink', 'data-dots-pink')}
          ${owl('green', 'owl-dots-green', 'data-dots-green')}
          ${cursor('pink')}${cursor('green')}
          <div class="owl-dots-finale" data-dots-finale>
            ${['silver','pink','yellow','green','blue','orange'].map(name => owl(name, `owl-dots-final-${name}`, `data-dots-final-owl="${name}"`)).join('')}
          </div>
        </div>
      </div>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=dots&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icons = {
    pause:'<path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    play:'<path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/>',
    replay:'<path d="M2 4a4 4 0 1 1-.2 3M2 1.5V4h2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  let scene, controlGroup, toggle, resizeObserver, assetsReady;
  let animations = [];
  let userPaused = reducedMotion.matches;
  let pendingMount = false;
  let generation = 0;
  const frame = (at, styles, easing = MOTION.drift) => ({offset:at / TIMING.loop, ...styles, easing});
  const pose = (at, x, y, rotation = 0, opacity = 1, scale = 1, easing) =>
    frame(at, {opacity, transform:`translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${scale})`}, easing);

  function animate(node, frames) {
    if (!node) return;
    animations.push(node.animate(frames, {duration:TIMING.loop, iterations:Infinity, fill:'both', easing:'linear'}));
  }
  function animateCopy(name, arrivals, exit) {
    scene.querySelectorAll(`[data-dots-copy="${name}"] > span`).forEach((node, index) => {
      const arrival = arrivals[index];
      animate(node, [
        frame(0, {opacity:0, transform:'translateY(14px)'}),
        frame(arrival, {opacity:0, transform:'translateY(14px)'}, MOTION.entrance),
        frame(arrival + TIMING.lineEntrance, {opacity:1, transform:'translateY(0)'}),
        frame(exit, {opacity:1, transform:'translateY(0)'}),
        frame(exit + TIMING.lineExit, {opacity:0, transform:'translateY(-10px)'}),
        frame(TIMING.loop, {opacity:0, transform:'translateY(-10px)'}),
      ]);
    });
  }
  function createAnimation() {
    animate(scene.querySelector('[data-dots-brand]'), [
      frame(0, {opacity:1}), frame(TIMING.openingExit, {opacity:1}),
      frame(1660, {opacity:0}), frame(11480, {opacity:0}),
      frame(11740, {opacity:1}), frame(TIMING.loop, {opacity:1}),
    ]);
    animate(scene.querySelector('[data-dots-copy="opening"]'), [
      pose(0, 0, 0), pose(TIMING.openingExit, 0, 0), pose(1660, 0, -12, 0, 0),
      pose(TIMING.openingReturn, 0, 12, 0, 0, 1, MOTION.entrance), pose(13980, 0, 0), pose(TIMING.loop, 0, 0),
    ]);
    animateCopy('proactive', [1760, 1920, 2140, 2430, 2740], TIMING.proactiveExit);
    animateCopy('learning', [5560, 5820, 6220], TIMING.learningExit);
    animateCopy('helping', [8750, 8950, 9150, 9350], TIMING.helpingExit);
    animateCopy('finale', [11760, 11960], TIMING.finaleExit);
    animate(scene.querySelector('[data-dots-opening-owl]'), [
      pose(0, 0, 6, -6), pose(700, 0, -5, 4), pose(1320, 0, 3, -2),
      pose(1710, -22, 150, 13, 0), pose(13600, -10, 90, -10, 0),
      pose(13980, 0, 6, -6), pose(TIMING.loop, 0, 6, -6),
    ]);
    animate(scene.querySelector('[data-dots-yellow]'), [
      pose(0, 50, 240, 12, 0), pose(1700, 50, 240, 12, 0, 1, MOTION.sweep),
      pose(2210, 0, 0, -6), pose(3250, -5, -10, 3), pose(4400, 3, -3, -4),
      pose(5050, 0, 0, -3), pose(5510, 60, 250, 12, 0), pose(TIMING.loop, 60, 250, 12, 0),
    ]);
    animate(scene.querySelector('[data-dots-pink]'), [
      pose(0, 220, -100, 40, 0), pose(8580, 220, -100, 40, 0, 1, MOTION.sweep),
      pose(9150, 0, 0, 24), pose(10000, -4, 8, 20), pose(10850, 0, 0, 25),
      pose(11400, 240, -110, 42, 0), pose(TIMING.loop, 240, -110, 42, 0),
    ]);
    animate(scene.querySelector('[data-dots-green]'), [
      pose(0, -230, 120, -24, 0), pose(8750, -230, 120, -24, 0, 1, MOTION.sweep),
      pose(9340, 0, 0, -7), pose(10150, 5, -8, 1), pose(10900, 0, 0, -5),
      pose(11440, -240, 140, -25, 0), pose(TIMING.loop, -240, 140, -25, 0),
    ]);
    ['pink', 'green'].forEach((name, index) => {
      const start = 9210 + index * 180;
      const rotation = name === 'pink' ? 18 : 88;
      animate(scene.querySelector(`[data-dots-cursor="${name}"]`), [
        pose(0, 0, 10, rotation, 0), pose(start, 0, 10, rotation, 0, .7, MOTION.entrance),
        pose(start + 240, 0, 0, rotation), pose(10500, index ? 4 : -4, -4, rotation + 5),
        pose(11030, 0, 0, rotation), pose(11230, 0, 8, rotation, 0), pose(TIMING.loop, 0, 8, rotation, 0),
      ]);
    });
    const finalTilts = {silver:-3, pink:-13, yellow:10, green:-9, blue:3, orange:12};
    scene.querySelectorAll('[data-dots-final-owl]').forEach((node, index) => {
      const arrival = 11220 + index * 65;
      const tilt = finalTilts[node.dataset.dotsFinalOwl];
      animate(node, [
        pose(0, -620, -150, -32, 0), pose(arrival, -620, -150, -32, 0, 1, MOTION.sweep),
        pose(arrival + 250, -180, -70, tilt - 14, 1, 1, MOTION.sweep),
        pose(arrival + 850, 0, 0, tilt), pose(13000, index % 2 ? 2 : -2, -4, tilt + 2),
        pose(13520, 0, 0, tilt), pose(13830, index % 2 ? 30 : -30, 75, tilt, 0),
        pose(TIMING.loop, -620, -150, -32, 0),
      ]);
    });
    const start = document.timeline.currentTime;
    animations.forEach(animation => { animation.startTime = start; });
  }
  function updateControl() {
    if (!controlGroup) return;
    controlGroup.hidden = document.body.dataset.flowStep !== 'intro';
    controlGroup.querySelectorAll('button').forEach(button => { button.disabled = !animations.length; });
    const action = userPaused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', `${action} Owl animation`);
    toggle.title = `${action} Owl animation`;
    toggle.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true">${icons[action.toLowerCase()]}</svg>`;
  }
  function syncPlayback() {
    const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => paused ? animation.pause() : animation.play());
    updateControl();
  }
  function setPaused(value) { userPaused = value; syncPlayback(); }
  function replay() {
    animations.forEach(animation => { animation.currentTime = 0; });
    setPaused(false);
  }
  function resize() {
    if (scene) scene.style.setProperty('--dots-scale', String(scene.getBoundingClientRect().width / STAGE.width));
  }
  function waitForArtwork() {
    assetsReady ||= Promise.all([...artworkSources].map(src => {
      const image = new Image();
      image.src = src;
      return image.decode().catch(() => {});
    }));
    return Promise.all([assetsReady, document.fonts.load('700 40px "Inter Display"').catch(() => [])]);
  }
  function mount() {
    const next = document.querySelector('[data-dots-scene]');
    const picker = document.querySelector('#intro-version-picker');
    if (next && !picker) return;
    if (next !== scene) {
      generation++;
      animations.forEach(animation => animation.cancel());
      animations = [];
      resizeObserver?.disconnect();
      controlGroup?.remove();
      controlGroup = toggle = null;
      scene = next;
      userPaused = reducedMotion.matches;
      if (scene) {
        controlGroup = document.createElement('div');
        controlGroup.className = 'owl-dots-controls';
        controlGroup.setAttribute('role', 'group');
        controlGroup.setAttribute('aria-label', 'Owl animation controls');
        controlGroup.innerHTML = `<button class="owl-intro-animation-control owl-dots-control" type="button" data-dots-toggle></button><button class="owl-intro-animation-control owl-dots-control" type="button" data-dots-replay aria-label="Replay Owl animation" title="Replay Owl animation"><svg viewBox="0 0 12 12" aria-hidden="true">${icons.replay}</svg></button>`;
        picker.prepend(controlGroup);
        toggle = controlGroup.querySelector('[data-dots-toggle]');
        toggle.addEventListener('click', () => setPaused(!userPaused));
        controlGroup.querySelector('[data-dots-replay]').addEventListener('click', replay);
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(scene);
        resize();
        const currentGeneration = generation;
        waitForArtwork().then(() => {
          if (currentGeneration !== generation || !scene?.isConnected) return;
          createAnimation();
          scene.dataset.ready = 'true';
          syncPlayback();
        });
      }
    }
    syncPlayback();
  }
  function afterRender() {
    if (pendingMount) return;
    pendingMount = true;
    queueMicrotask(() => { pendingMount = false; mount(); });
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
  window.OwlIntroDots = Object.freeze({
    pause:() => setPaused(true),
    resume:() => setPaused(false),
    replay,
    seek(time) {
      const position = Math.max(0, Number(time) || 0) % TIMING.loop;
      animations.forEach(animation => { animation.currentTime = position; });
      syncPlayback();
    },
    getState:() => ({mounted:Boolean(scene), paused:userPaused, time:animations[0]?.currentTime || 0, duration:TIMING.loop}),
  });
})();
