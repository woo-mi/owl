(() => {
  'use strict';
  /* ANIMATION STORYBOARD — one 8.4-second loop
   *    0ms   the five original V1 owls rest beneath the W
   *  900ms   orange crouches, then hops out to the left
   * 1750ms   a high leap lands on the W's left shoulder
   * 2950ms   a short hop lands on its middle peak
   * 3950ms   another hop reaches the right shoulder
   * 5000ms   orange jumps down beside the W
   * 6100ms   one last hop returns to the group
   * 7000ms   settle and rest before repeating
   */
  const TIMING = {
    firstHop: 900,      // leave the group
    climb: 1750,        // leap onto the W
    middle: 2950,       // cross to the middle
    right: 3950,        // cross to the right
    descend: 5000,      // jump back to the ground
    returnHome: 6100,   // rejoin the group
    rest: 7000,         // hold the original composition
    loop: 8400,        // repeat after a breathing pause
    crouch: 130,        // anticipation before each jump
    impact: 90,         // compress on landing
    rebound: 130,       // rebound above resting height
    settle: 180,        // settle gently
  };
  const OWL = {
    width: 78, height: 80, // match V1's orange owl
    home: {x:165, y:304},  // coordinates locate the owl's feet
    squatX: 1.12, squatY: .86,
    stretchX: .94, stretchY: 1.08,
    reboundX: .98, reboundY: 1.03,
    tilt: 9, samples: 32,
  };
  const STOPS = {
    home: OWL.home,
    leftGround: {x:13, y:275},
    leftTop: {x:53, y:38},
    middleTop: {x:165, y:38},
    rightTop: {x:278, y:38},
    rightGround: {x:317, y:275},
  };
  const HOPS = [
    {at:TIMING.firstHop, from:'home', to:'leftGround', flight:520, lift:58},
    {at:TIMING.climb, from:'leftGround', to:'leftTop', flight:820, lift:28},
    {at:TIMING.middle, from:'leftTop', to:'middleTop', flight:600, lift:28},
    {at:TIMING.right, from:'middleTop', to:'rightTop', flight:600, lift:28},
    {at:TIMING.descend, from:'rightTop', to:'rightGround', flight:790, lift:38},
    {at:TIMING.returnHome, from:'rightGround', to:'home', flight:580, lift:64},
  ];
  const TEAM = [
    {color:'blue', x:23, y:209, width:62, height:63, crop:'82 139 253 258'},
    {color:'pink', x:245, y:207, width:65, height:63, crop:'72 132 269 259'},
    {color:'green', x:70, y:225, width:76, height:74, crop:'77 139 260 252'},
    {color:'purple', x:191, y:225, width:72, height:73, crop:'85 142 245 246'},
  ];
  const image = (color, crop, x, y, width, height) => `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${crop}" overflow="hidden"><image href="assets/intro-v1-animation/${color}.png" width="416" height="416"/></svg>`;

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v1-animation'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-pen-v1 owl-intro-v1-animation">
      <div class="owl-intro-animation-scene">
        <svg class="owl-intro-animation-art" viewBox="-30 -100 390 420" role="img" aria-labelledby="intro-animation-title">
          <title id="intro-animation-title">An orange Owl playfully hops around the WisdomAI W while four colorful teammates watch</title>
          <defs><filter id="intro-animation-shadow" x="-60%" y="-150%" width="220%" height="400%"><feGaussianBlur stdDeviation="3"/></filter></defs>
          <path class="owl-intro-animation-w" d="M20 38H81L108 182L137 38H192L222 182L250 38H311L257 245H195L165 111L135 245H74Z"/>
          ${TEAM.map(owl => `<ellipse cx="${owl.x + owl.width / 2}" cy="${owl.y + owl.height - 1}" rx="${owl.width * .4}" ry="4" fill="#28303d" opacity=".14" filter="url(#intro-animation-shadow)"/>${image(owl.color, owl.crop, owl.x, owl.y, owl.width, owl.height)}`).join('')}
          <g data-owl-shadow transform="translate(165 304)"><ellipse rx="30" ry="4" fill="#28303d" opacity=".17" filter="url(#intro-animation-shadow)"/></g>
          <g data-owl-position transform="translate(165 304)">
            <g data-owl-body>${image('orange', '83 136 248 253', -OWL.width / 2, -OWL.height, OWL.width, OWL.height)}</g>
          </g>
        </svg>
        <button class="owl-intro-animation-control" type="button" data-animation-toggle data-paused="false" aria-label="Pause owl animation" title="Pause animation">
          <svg class="animation-pause-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          <svg class="animation-play-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/></svg>
        </button>
      </div>
      <h1 id="intro-title" tabindex="-1">Introduce AI Teammate Owls</h1>
      <p class="owl-intro-description">We are shipping with wisdom which is overlooking everything that is important to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v1-animation&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let animations = [];
  let userPaused = reducedMotion.matches;
  let pendingRender = false;

  function keyframes() {
    const travel = [];
    const body = [];
    const shadow = [];
    const addTravel = (at, x, y) => travel.push({offset:at / TIMING.loop, transform:`translate(${x}px, ${y}px)`});
    const addBody = (at, rotation = 0, sx = 1, sy = 1) => body.push({offset:at / TIMING.loop, transform:`rotate(${rotation}deg) scale(${sx}, ${sy})`});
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
      // Split a ballistic arc at its apex; asymmetric timing gives a natural
      // climb/descent even when takeoff and landing heights differ greatly.
      const rise = Math.sqrt(from.y - apex);
      const fall = Math.sqrt(to.y - apex);
      const apexTime = rise / (rise + fall);
      addTravel(hop.at, from.x, from.y);
      addTravel(takeoff, from.x, from.y);
      addBody(hop.at);
      addBody(takeoff, -direction * 3, OWL.squatX, OWL.squatY);
      addBody(takeoff + TIMING.impact, direction * OWL.tilt, OWL.stretchX, OWL.stretchY);
      addBody(takeoff + hop.flight * .65, direction * OWL.tilt * .4);
      addBody(land, 0, OWL.squatX, OWL.squatY);
      addBody(land + TIMING.rebound, 0, OWL.reboundX, OWL.reboundY);
      addBody(land + TIMING.settle);
      addShadow(hop.at, from.x, from.y);
      addShadow(takeoff, from.x, from.y);
      for (let i = 1; i <= OWL.samples; i++) {
        const progress = i / OWL.samples;
        const x = from.x + (to.x - from.x) * progress;
        const beforeApex = progress < apexTime;
        const phase = beforeApex ? 1 - progress / apexTime : (progress - apexTime) / (1 - apexTime);
        const y = apex + (beforeApex ? from.y - apex : to.y - apex) * phase * phase;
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
    const toggle = scene?.querySelector('[data-animation-toggle]');
    if (!toggle) return;
    toggle.dataset.paused = String(userPaused);
    toggle.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} owl animation`);
    toggle.title = `${userPaused ? 'Play' : 'Pause'} animation`;
  }

  function mount() {
    const next = document.querySelector('.owl-intro-animation-scene');
    if (next !== scene) {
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
        scene.querySelector('[data-animation-toggle]').addEventListener('click', () => {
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
