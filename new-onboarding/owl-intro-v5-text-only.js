(() => {
  'use strict';
  /* ANIMATION STORYBOARD — play once, then become the O
   *    0ms   the silver Appearance V2 owl appears above the A
   *  400ms   roll steadily across the letter tops, easing in and out
   * 3400ms   stop above the O and pause, facing forward
   * 4020ms   a small crouch anticipates the hop
   * 4140ms   lift off, with a little stretch
   * 4360ms   reach the top of a compact hop
   * 4460ms   fade the O as the owl descends into its place
   * 4640ms   land in the O's original footprint
   * 4960ms   settle softly and stay in the heading
   */
  const TIMING = {
    appear: 180,       // reveal the owl above A
    roll: 400,         // begin the roll
    stop: 3400,        // finish the slower, three-second roll upright
    crouch: 4020,      // hold still for 620ms before anticipation
    takeoff: 4140,     // leave the letter tops
    apex: 4360,        // top of the little hop
    fadeLetter: 4460,  // replace the O during descent
    hideLetter: 4620,  // the O is gone before contact
    land: 4640,        // owl reaches the O's center
    impact: 4720,      // a soft, brief compression
    settle: 4960,      // return to the round resting shape
  };
  const OWL = {
    size: 46,                         // moving owl diameter in CSS pixels
    color: '#B7B9B7',                  // Appearance V2 Silver
    config: {head:'round', eyes:'solid', goggles:'classic', horns:'none'},
    crop: '2 3 64 62',                 // trim the existing artwork's transparent margin
    clearance: 2,                     // fur rests just above the cap-height line
    hop: 22,                          // compact lift before landing
    bob: 0.35,                        // almost level, with a subtle rolling weight shift
    acceleration: 0.22,               // smooth velocity ramps with a steady middle speed
    crouchScale: {x:1.055, y:0.925},    // gentle anticipation
    stretchScale: {x:0.975, y:1.035},   // small lift-off stretch
    impactScale: {x:1.055, y:0.94},     // one soft landing, without repeated bouncing
    samples: 96,                      // smooth, deterministic movement tracks
    shapeEase: 'cubic-bezier(.35, 0, .2, 1)',
  };
  const artwork = window.Owl3DArtwork.render(OWL.config, OWL.color, {preserveBodySize:true})
    .replace('viewBox="0 0 68 68"', `viewBox="${OWL.crop}"`);
  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v5-text-only'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-v5-text-only-content" style="--owl-intro-rolling-size:${OWL.size}px">
      <h1 id="intro-title" class="text-heading-l" tabindex="-1" aria-label="AI Teammate Owl"><span class="owl-intro-v5-word" aria-hidden="true"><span data-v5-start-letter>A</span>I</span> <span class="owl-intro-v5-word" aria-hidden="true">Teammate</span> <span class="owl-intro-v5-word" aria-hidden="true"><span data-v5-replaced-letter>O</span>wl</span><span class="owl-intro-v5-rolling-owl" data-v5-rolling-owl aria-hidden="true"><span data-v5-rolling-body>${artwork}</span></span></h1>
      <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including Reports, Apps, and Domains, to proactively stay on top of everything that matters to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v5-text-only&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene, resizeObserver, animationFrame;
  let animations = [];
  let pendingMount = false;
  let ready = false;
  let artworkReady;
  let measured = '';
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  const steadyRoll = progress => {
    const edge = OWL.acceleration;
    // Integrate a cosine velocity ramp: speed and acceleration both join
    // smoothly at the start, steady middle, and final resting pose.
    const ramp = value => (value - edge * Math.sin(Math.PI * value / edge) / Math.PI) / (2 * (1 - edge));
    if (progress < edge) return ramp(progress);
    if (progress > 1 - edge) return 1 - ramp(1 - progress);
    return (progress - edge / 2) / (1 - edge);
  };

  function measure() {
    const title = scene.querySelector('h1');
    const heading = title.getBoundingClientRect();
    const start = scene.querySelector('[data-v5-start-letter]').getBoundingClientRect();
    const target = scene.querySelector('[data-v5-replaced-letter]').getBoundingClientRect();
    const style = getComputedStyle(title);
    const context = document.createElement('canvas').getContext('2d');
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const glyph = context.measureText('O');
    const lineHeight = parseFloat(style.lineHeight);
    const ascent = glyph.fontBoundingBoxAscent;
    const descent = glyph.fontBoundingBoxDescent;
    const baseline = (lineHeight - ascent - descent) / 2 + ascent;
    const capTop = baseline - glyph.actualBoundingBoxAscent;
    const diameter = glyph.actualBoundingBoxAscent + glyph.actualBoundingBoxDescent;
    return {
      startX:start.left - heading.left + start.width / 2,
      targetX:target.left - heading.left + target.width / 2,
      railY:start.top - heading.top + capTop - OWL.size / 2 - OWL.clearance,
      targetY:target.top - heading.top + capTop + diameter / 2,
      scale:1, // keep the rolling owl's full size after it replaces the O
      signature:[heading.width, heading.height, start.x, start.y, target.x, target.y].join(','),
    };
  }
  function createTracks(geometry) {
    const {startX, targetX, railY, targetY, scale} = geometry;
    const distance = targetX - startX;
    const turns = Math.sign(distance || 1) * Math.max(1, Math.round(Math.abs(distance) / (Math.PI * OWL.size)));
    const rotation = turns * 360;
    const travel = [], body = [];
    const position = (at, x, y) => travel.push({offset:at / TIMING.settle, transform:`translate(${x - OWL.size / 2}px, ${y - OWL.size / 2}px)`});
    const shape = (at, angle = rotation, sx = 1, sy = sx) => body.push({offset:at / TIMING.settle, transform:`rotate(${angle}deg) scale(${sx}, ${sy})`, easing:OWL.shapeEase});
    position(0, startX, railY);
    position(TIMING.roll, startX, railY);
    shape(0, 0);shape(TIMING.roll, 0);
    body.at(-1).easing = 'linear'; // match the position track from the first rolling frame
    for (let index = 1; index <= OWL.samples; index++) {
      const progress = index / OWL.samples;
      const eased = steadyRoll(progress);
      const at = TIMING.roll + (TIMING.stop - TIMING.roll) * progress;
      position(at, startX + distance * eased, railY - Math.sin(eased * Math.PI * Math.abs(turns)) ** 2 * OWL.bob);
      body.push({offset:at / TIMING.settle, transform:`rotate(${rotation * eased}deg) scale(1)`, easing:'linear'});
    }
    position(TIMING.takeoff, targetX, railY);
    const apexY = railY - OWL.hop;
    for (let index = 1; index <= OWL.samples; index++) {
      const at = TIMING.takeoff + (TIMING.land - TIMING.takeoff) * index / OWL.samples;
      const rising = at <= TIMING.apex;
      const progress = rising ? clamp((at - TIMING.takeoff) / (TIMING.apex - TIMING.takeoff)) : clamp((at - TIMING.apex) / (TIMING.land - TIMING.apex));
      const y = rising ? railY + (apexY - railY) * (1 - (1 - progress) ** 2) : apexY + (targetY - apexY) * smooth(progress);
      position(at, targetX, y);
    }
    position(TIMING.settle, targetX, targetY);
    shape(TIMING.crouch);
    shape(TIMING.takeoff, rotation, OWL.crouchScale.x, OWL.crouchScale.y);
    shape(TIMING.apex, rotation, OWL.stretchScale.x, OWL.stretchScale.y);
    shape(TIMING.land, rotation, scale);
    shape(TIMING.impact, rotation, scale * OWL.impactScale.x, scale * OWL.impactScale.y);
    shape(TIMING.settle, rotation, scale);
    const letter = [
      {offset:0, opacity:1},
      {offset:TIMING.fadeLetter / TIMING.settle, opacity:1},
      {offset:TIMING.hideLetter / TIMING.settle, opacity:0},
      {offset:1, opacity:0},
    ];
    return {travel, body, letter};
  }
  function syncPlayback() {
    if (!animations.length) return;
    if (reducedMotion.matches) {
      animations.forEach(animation => { animation.finish(); });
      return;
    }
    const paused = document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => {
      if (animation.playState === 'finished') return;
      paused ? animation.pause() : animation.play();
    });
  }
  function layout() {
    if (!ready || !scene?.isConnected || document.body.dataset.flowStep !== 'intro') return;
    const geometry = measure();
    if (geometry.signature === measured) return;
    measured = geometry.signature;
    const elapsed = animations[0]?.currentTime || 0;
    animations.forEach(animation => animation.cancel());
    const tracks = createTracks(geometry);
    const options = {duration:TIMING.settle, fill:'both', easing:'linear'};
    const owl = scene.querySelector('[data-v5-rolling-owl]');
    animations = [
      owl.animate(tracks.travel, options),
      scene.querySelector('[data-v5-rolling-body]').animate(tracks.body, options),
      scene.querySelector('[data-v5-replaced-letter]').animate(tracks.letter, options),
      owl.animate([{offset:0, opacity:0}, {offset:TIMING.appear / TIMING.settle, opacity:1}, {offset:1, opacity:1}], options),
    ];
    const start = document.timeline.currentTime - elapsed;
    animations.forEach(animation => { animation.startTime = start; });
    owl.style.visibility = 'visible';
    syncPlayback();
  }
  function scheduleLayout() {
    cancelAnimationFrame(animationFrame);
    animationFrame = requestAnimationFrame(layout);
  }
  function mount() {
    const next = document.querySelector('.owl-intro-v5-text-only-content');
    if (next !== scene) {
      animations.forEach(animation => animation.cancel());
      animations = [];
      resizeObserver?.disconnect();
      cancelAnimationFrame(animationFrame);
      scene = next;
      measured = '';
      ready = false;
      if (scene) {
        const current = scene;
        artworkReady ||= (() => {
          const image = new Image();
          image.src = 'assets/owl-soft-blue.png';
          return image.decode().then(() => true, () => false);
        })();
        const headingFont = document.fonts.load('600 48px "Inter Display"', 'AI Teammate Owl')
          .catch(() => [])
          .then(() => document.fonts.ready);
        Promise.all([headingFont, artworkReady]).then(([, loaded]) => {
          if (scene !== current || !loaded) return;
          ready = true;
          resizeObserver = new ResizeObserver(scheduleLayout);
          resizeObserver.observe(scene.querySelector('h1'));
          scheduleLayout();
        });
      }
    }
    scheduleLayout();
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
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('DOMContentLoaded', afterRender, {once:true});
})();
