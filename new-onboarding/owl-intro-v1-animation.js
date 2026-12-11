(() => {
  'use strict';
  /* ANIMATION STORYBOARD — one 10.8-second loop
   *    0ms   one blue owl rests beneath the W
   *  900ms   blue crouches, then hops out to the left
   * 2100ms   a high leap lands on the W's left shoulder
   * 3700ms   a short hop lands on its middle peak
   * 5050ms   another hop reaches the right shoulder
   * 6400ms   blue jumps down beside the W
   * 8000ms   one last hop returns beneath the W
   * 9250ms   settle and rest before repeating
   */
  const TIMING = {
    firstHop: 900,      // hop to the left of the W
    climb: 2100,        // leap onto the W
    middle: 3700,       // cross to the middle
    right: 5050,        // cross to the right
    descend: 6400,      // jump back to the ground
    returnHome: 8000,   // return beneath the W
    rest: 9250,         // hold the resting pose
    loop: 10800,        // repeat after a breathing pause
    crouch: 170,        // anticipation before each jump
    launchStretch: 120, // ease out of the crouch
    impact: 80,         // gentle compression after contact
    rebound: 190,       // small rebound above resting height
    settle: 300,        // softly ease back to the resting pose
  };
  const OWL = {
    width: 89.7, height: 92, // enlarge the owl 15% while keeping its feet anchored
    color: '#2B63DC',                 // Appearance V2 Blue
    config: {head:'rounded', eyes:'solid', goggles:'classic', horns:'feathered'},
    imageWidth: 1254, imageHeight: 1254,
    crop: '50 73 1156 1136', // retain the front-facing outline and existing landing baseline
    home: {x:165, y:286},  // coordinates locate the owl's feet
    footInset: 4.025,     // scale the transparent foot inset with the larger owl
    squatX: 1.07, squatY: .93,
    stretchX: .97, stretchY: 1.045,
    reboundX: .99, reboundY: 1.015,
    tilt: 6, samples: 48,
    horizontalEase: .35,  // soften the ends without accelerating the middle
    bodyEase: 'cubic-bezier(.4, 0, .2, 1)',
  };
  // Shrink only the W about its bottom center; its landing points follow the
  // same transform while the owl, home position, and ground remain unchanged.
  const WORDMARK = {scale:.9, centerX:165.33, bottomY:224.3};
  const wordmarkPoint = (x, y) => ({
    x:WORDMARK.centerX + (x - WORDMARK.centerX) * WORDMARK.scale,
    y:WORDMARK.bottomY + (y - WORDMARK.bottomY) * WORDMARK.scale,
  });
  const wordmarkTransform = `translate(${WORDMARK.centerX} ${WORDMARK.bottomY}) scale(${WORDMARK.scale}) translate(${-WORDMARK.centerX} ${-WORDMARK.bottomY})`;
  const STOPS = {
    home: OWL.home,
    leftGround: {x:28.2, y:257},
    leftTop: wordmarkPoint(52.96, 38),
    middleTop: wordmarkPoint(165.33, 38),
    rightTop: wordmarkPoint(277.71, 38),
    rightGround: {x:301.8, y:257},
  };
  const HOPS = [
    {at:TIMING.firstHop, from:'home', to:'leftGround', flight:650, lift:58},
    {at:TIMING.climb, from:'leftGround', to:'leftTop', flight:1025, lift:28},
    {at:TIMING.middle, from:'leftTop', to:'middleTop', flight:750, lift:28},
    {at:TIMING.right, from:'middleTop', to:'rightTop', flight:750, lift:28},
    {at:TIMING.descend, from:'rightTop', to:'rightGround', flight:990, lift:38},
    {at:TIMING.returnHome, from:'rightGround', to:'home', flight:725, lift:64},
  ];
  // Reuse Appearance V2's exact tint and pale-face treatment at the original
  // source dimensions, keeping the existing crop and every landing coordinate.
  const artwork = window.Owl3DArtwork.render(OWL.config, OWL.color, {preserveBodySize:true})
    .replace('<svg ', `<svg width="${OWL.imageWidth}" height="${OWL.imageHeight}" `);
  const image = (x, y, width, height) => `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${OWL.crop}" overflow="hidden">${artwork}</svg>`;

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v1-animation'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-pen-v1 owl-intro-v1-animation">
      <div class="owl-intro-animation-scene">
        <svg class="owl-intro-animation-art" viewBox="-30 -100 390 420" role="img" aria-labelledby="intro-animation-title">
          <title id="intro-animation-title">One front-facing blue Owl playfully hops around the WisdomAI W</title>
          <defs><filter id="intro-animation-shadow" x="-60%" y="-150%" width="220%" height="400%"><feGaussianBlur stdDeviation="3"/></filter></defs>
          <!-- Keep the fitted Inter Display glyph, then scale it with its landing points. -->
          <text class="owl-intro-animation-w" x="0" y="0" font-family="Inter Display, sans-serif" font-size="1000" font-weight="600" letter-spacing="0" transform="${wordmarkTransform} translate(32.810056 224.3) scale(.2704570163 .2560687248)">W</text>
          <g data-owl-shadow transform="translate(${OWL.home.x} ${OWL.home.y})"><ellipse rx="30" ry="4" fill="#28303d" opacity=".17" filter="url(#intro-animation-shadow)"/></g>
          <g data-owl-position transform="translate(${OWL.home.x} ${OWL.home.y})">
            <g data-owl-body>${image(-OWL.width / 2, -OWL.height + OWL.footInset, OWL.width, OWL.height)}</g>
          </g>
        </svg>
        <button class="owl-intro-animation-control" type="button" data-animation-toggle data-paused="false" aria-label="Pause owl animation" title="Pause animation">
          <svg class="animation-pause-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          <svg class="animation-play-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/></svg>
        </button>
      </div>
      <h1 id="intro-title" tabindex="-1">AI Teammate Owls</h1>
      <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively stay on top of everything that matters to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v1-animation&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let toggle;
  let animations = [];
  let userPaused = reducedMotion.matches;
  let pendingRender = false;

  function keyframes() {
    const travel = [];
    const body = [];
    const shadow = [];
    const addTravel = (at, x, y) => travel.push({offset:at / TIMING.loop, transform:`translate(${x}px, ${y}px)`});
    const addBody = (at, rotation = 0, sx = 1, sy = 1) => body.push({offset:at / TIMING.loop, transform:`rotate(${rotation}deg) scale(${sx}, ${sy})`, easing:OWL.bodyEase});
    const addShadow = (at, x, y, altitude = 0) => shadow.push({offset:at / TIMING.loop, transform:`translate(${x}px, ${y}px) scale(${1 - altitude * .55})`, opacity:1 - altitude * .75});
    addTravel(0, OWL.home.x, OWL.home.y);
    addBody(0);
    addShadow(0, OWL.home.x, OWL.home.y);

    HOPS.forEach(hop => {
      const from = STOPS[hop.from];
      const to = STOPS[hop.to];
      const takeoff = hop.at + TIMING.crouch;
      const land = takeoff + hop.flight;
      const direction = Math.sign(to.x - from.x);
      const apex = Math.min(from.y, to.y) - hop.lift;
      // Split the arc at its apex, then ease the descent to zero vertical
      // speed at contact. Unequal heights keep a natural climb/descent balance.
      const rise = Math.sqrt(from.y - apex);
      const fall = Math.sqrt(to.y - apex);
      const apexTime = rise / (rise + fall);
      addTravel(hop.at, from.x, from.y);
      addTravel(takeoff, from.x, from.y);
      addBody(hop.at);
      addBody(takeoff, -direction * 3, OWL.squatX, OWL.squatY);
      addBody(takeoff + TIMING.launchStretch, direction * OWL.tilt, OWL.stretchX, OWL.stretchY);
      addBody(takeoff + hop.flight * .65, direction * OWL.tilt * .4);
      addBody(land);
      addBody(land + TIMING.impact, 0, OWL.squatX, OWL.squatY);
      addBody(land + TIMING.rebound, 0, OWL.reboundX, OWL.reboundY);
      addBody(land + TIMING.settle);
      addShadow(hop.at, from.x, from.y);
      addShadow(takeoff, from.x, from.y);
      for (let i = 1; i <= OWL.samples; i++) {
        const progress = i / OWL.samples;
        const smoothProgress = progress * progress * (3 - 2 * progress);
        const xProgress = progress + OWL.horizontalEase * (smoothProgress - progress);
        const x = from.x + (to.x - from.x) * xProgress;
        const beforeApex = progress < apexTime;
        const phase = beforeApex ? 1 - progress / apexTime : (progress - apexTime) / (1 - apexTime);
        const heightProgress = beforeApex ? phase * phase : phase * phase * (3 - 2 * phase);
        const y = apex + (beforeApex ? from.y - apex : to.y - apex) * heightProgress;
        const at = takeoff + hop.flight * progress;
        addTravel(at, x, y);
        addShadow(at, x, from.y + (to.y - from.y) * progress, Math.sin(Math.PI * progress));
      }
    });
    addTravel(TIMING.rest, OWL.home.x, OWL.home.y);
    addBody(TIMING.rest);
    addShadow(TIMING.rest, OWL.home.x, OWL.home.y);
    addTravel(TIMING.loop, OWL.home.x, OWL.home.y);
    addBody(TIMING.loop);
    addShadow(TIMING.loop, OWL.home.x, OWL.home.y);
    return {travel, body, shadow};
  }

  function syncPlayback() {
    const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    animations.forEach(animation => paused ? animation.pause() : animation.play());
    if (!toggle) return;
    toggle.dataset.paused = String(userPaused);
    toggle.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} owl animation`);
    toggle.title = `${userPaused ? 'Play' : 'Pause'} animation`;
  }

  function mount() {
    const next = document.querySelector('.owl-intro-animation-scene');
    const controls = document.querySelector('#intro-version-picker');
    // The flow can render before the deferred version picker is created.
    if (next && !controls) return;
    if (next !== scene) {
      toggle?.remove();
      toggle = null;
      animations.forEach(animation => animation.cancel());
      animations = [];
      scene = next;
      userPaused = reducedMotion.matches;
      if (scene) {
        const frames = keyframes();
        const options = {duration:TIMING.loop, iterations:Infinity, easing:'linear'};
        animations = [
          scene.querySelector('[data-owl-position]').animate(frames.travel, options),
          scene.querySelector('[data-owl-body]').animate(frames.body, options),
          scene.querySelector('[data-owl-shadow]').animate(frames.shadow, options),
        ];
        // Align all three tracks, including the body squash and contact shadow.
        const start = document.timeline.currentTime;
        animations.forEach(animation => { animation.startTime = start; });
        toggle = scene.querySelector('[data-animation-toggle]');
        controls.append(toggle);
        toggle.addEventListener('click', () => {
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
  // Deferred scripts register the screen before the existing renderer runs.
  document.addEventListener('DOMContentLoaded', afterRender, {once:true});
})();
