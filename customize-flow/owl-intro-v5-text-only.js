(() => {
  'use strict';
  /* ANIMATION STORYBOARD — play once, then become the O
   *    0ms   the selected owl appears above the A
   *  400ms   roll steadily across the letter tops, easing in and out
   * 3400ms   stop above the O and pause, facing forward
   * 4020ms   a small crouch anticipates the hop
   * 4200ms   ease into lift-off, with a little stretch
   * 4520ms   reach the top of a compact hop
   * 4680ms   gradually fade the O during the slower descent
   * 5040ms   ease into the O's original footprint
   * 5520ms   settle softly and stay in the heading
   * Jump variation: replace the 400–3400ms roll with three upright hops.
   * Each hop anticipates, lifts, and lands before the shared final hop into O.
   */
  const TIMING = {
    appear: 180,       // reveal the owl above A
    roll: 400,         // begin the roll
    stop: 3400,        // finish the slower, three-second roll upright
    crouch: 4020,      // hold still for 620ms before anticipation
    takeoff: 4200,     // ease out of a 180ms anticipation
    apex: 4520,        // top of the little hop
    fadeLetter: 4680,  // gently replace the O during descent
    hideLetter: 5000,  // finish the 320ms fade before contact
    land: 5040,        // ease into the O's center over 520ms
    impact: 5160,      // a subtle, unhurried compression
    settle: 5520,      // return smoothly to the round resting shape
  };
  const OWL = {
    size: 46,                         // moving owl diameter in CSS pixels
    config: {head:'round', eyes:'solid', goggles:'classic', horns:'none'},
    crop: '2 3 64 62',                 // trim the existing artwork's transparent margin
    clearance: 2,                     // fur rests just above the cap-height line
    hop: 22,                          // compact lift before landing
    bob: 0.35,                        // almost level, with a subtle rolling weight shift
    acceleration: 0.22,               // smooth velocity ramps with a steady middle speed
    crouchScale: {x:1.035, y:0.955},    // gentle anticipation
    stretchScale: {x:0.985, y:1.02},    // subtle lift-off stretch
    impactScale: {x:1.025, y:0.975},    // restrained landing, without repeated bouncing
    samples: 96,                      // smooth, deterministic movement tracks
    shapeEase: 'cubic-bezier(.35, 0, .2, 1)',
  };
  const JUMP = {
    heights: [30, 38, 30],             // a slightly higher middle hop
    anticipation: 0.12,               // reserve the first part of each hop for a crouch
    landing: 0.86,                    // leave time to soften contact before the next hop
    tilt: 4,                          // stay upright with a little airborne weight shift
    samples: 192,
    poses: [
      {at:0, x:1, y:1},
      {at:0.12, x:1.06, y:0.94},
      {at:0.28, x:0.96, y:1.05},
      {at:0.5, x:1, y:1},
      {at:0.86, x:1, y:1},
      {at:0.93, x:1.045, y:0.965},
      {at:1, x:1, y:1},
    ],
  };
  window.OwlIntroScreens ||= {};
  function registerIntroduction(version, color, {nativeAppearance = false, keepRollingSize = false, motion = 'roll'} = {}) {
    // Tint the fur in sRGB, then restore the original bright face texture through
    // the renderer's pale-fur mask so darker bodies retain a white face.
    const filterId = `intro-${version}-fur-tint`;
    const matrix = [1, 3, 5].map(index => {
      const tint = (parseInt(color.slice(index, index + 2), 16) - 14) / 235;
      return `${1 - tint} 0 ${tint} 0 0`;
    }).join(' ') + ' 0 0 0 1 0';
    const tint = `<defs><filter id="${filterId}" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values="${matrix}"/></filter></defs>`;
    const baseArtwork = window.Owl3DArtwork.render(OWL.config, nativeAppearance ? color : '#B7B9B7', {preserveBodySize:true})
      .replace('viewBox="0 0 68 68"', `viewBox="${OWL.crop}"`);
    const artwork = nativeAppearance ? baseArtwork : baseArtwork
      .replace('data-owl-color="#B7B9B7"', `data-owl-color="${color}"`)
      .replace(/<g data-owl-body style="filter:[^"]*">/, `${tint}<g data-owl-body filter="url(#${filterId})">`)
      .replace('values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  5 5 -5 0 0" result="pale-fur"', 'values="0 0 1 0 0  0 0 1 0 0  0 0 1 0 0  5 5 -5 0 0" result="pale-fur"')
      .replace('<feFuncA type="linear" slope=".35"/>', '<feFuncA type="linear" slope="1"/>');
    window.OwlIntroScreens[version] = `
      <div class="owl-intro-content owl-intro-pen-content owl-intro-v5-text-only-content" data-v5-title-variant="${version}" style="--owl-intro-rolling-size:${OWL.size}px">
        <h1 id="intro-title" class="text-heading-l" tabindex="-1" aria-label="AI Teammate Owl"><span class="owl-intro-v5-word" aria-hidden="true"><span data-v5-start-letter>A</span>I</span> <span class="owl-intro-v5-word" aria-hidden="true">Teammate</span> <span class="owl-intro-v5-word" aria-hidden="true"><span data-v5-replaced-letter>O</span><span data-v5-word-tail>wl</span></span><span class="owl-intro-v5-rolling-owl" data-v5-rolling-owl aria-hidden="true"><span data-v5-rolling-body>${artwork}</span></span></h1>
        <p class="owl-intro-description">We’re shipping Wisdom across the entire product, including <strong>Reports</strong>, <strong>Apps</strong>, and <strong>Domains</strong>, to proactively stay on top of everything that matters to you.</p>
        <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=${version}&amp;step=connections">Get started</a>
      </div>`;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene, resizeObserver, animationFrame;
    let animations = [];
    let pendingMount = false;
    let ready = false;
    let userPaused = false;
    let artworkReady;
    let measured = '';
    // Zero velocity and acceleration at takeoff, the apex, and landing.
    const smooth = value => value ** 3 * (value * (value * 6 - 15) + 10);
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
        scale:keepRollingSize ? 1 : Math.min(diameter, target.width) / OWL.size,
        tailShift:keepRollingSize ? Math.max(0, (OWL.size - target.width) / 2) : 0,
        signature:[heading.width, heading.height, start.x, start.y, target.x, target.y].join(','),
      };
    }
    function createTracks(geometry) {
      const {startX, targetX, railY, targetY, scale, tailShift} = geometry;
      const distance = targetX - startX;
      const turns = Math.sign(distance || 1) * Math.max(1, Math.round(Math.abs(distance) / (Math.PI * OWL.size)));
      const rotation = motion === 'jump' ? 0 : turns * 360;
      const travel = [], body = [];
      const position = (at, x, y) => travel.push({offset:at / TIMING.settle, transform:`translate(${x - OWL.size / 2}px, ${y - OWL.size / 2}px)`});
      const shape = (at, angle = rotation, sx = 1, sy = sx) => body.push({offset:at / TIMING.settle, transform:`rotate(${angle}deg) scale(${sx}, ${sy})`, easing:OWL.shapeEase});
      position(0, startX, railY);
      position(TIMING.roll, startX, railY);
      shape(0, 0);shape(TIMING.roll, 0);
      body.at(-1).easing = 'linear'; // match the position track from the first rolling frame
      const samples = motion === 'jump' ? JUMP.samples : OWL.samples;
      for (let index = 1; index <= samples; index++) {
        const progress = index / samples;
        const at = TIMING.roll + (TIMING.stop - TIMING.roll) * progress;
        if (motion === 'jump') {
          const hop = Math.min(JUMP.heights.length - 1, Math.floor(progress * JUMP.heights.length));
          const phase = progress * JUMP.heights.length - hop;
          const flight = Math.max(0, Math.min(1, (phase - JUMP.anticipation) / (JUMP.landing - JUMP.anticipation)));
          const advance = (hop + smooth(flight)) / JUMP.heights.length;
          const lift = Math.sin(Math.PI * flight) ** 2 * JUMP.heights[hop];
          const nextPose = JUMP.poses.findIndex(pose => pose.at >= phase);
          const from = JUMP.poses[Math.max(0, nextPose - 1)];
          const to = JUMP.poses[nextPose];
          const blend = from === to ? 0 : smooth((phase - from.at) / (to.at - from.at));
          const sx = from.x + (to.x - from.x) * blend;
          const sy = from.y + (to.y - from.y) * blend;
          const angle = Math.sin(Math.PI * 2 * flight) * JUMP.tilt;
          position(at, startX + distance * advance, railY - lift);
          body.push({offset:at / TIMING.settle, transform:`rotate(${angle}deg) scale(${sx}, ${sy})`, easing:'linear'});
        } else {
          const eased = steadyRoll(progress);
          position(at, startX + distance * eased, railY - Math.sin(eased * Math.PI * Math.abs(turns)) ** 2 * OWL.bob);
          body.push({offset:at / TIMING.settle, transform:`rotate(${rotation * eased}deg) scale(1)`, easing:'linear'});
        }
      }
      position(TIMING.takeoff, targetX, railY);
      const apexY = railY - OWL.hop;
      // Sample each half separately so the apex is an exact shared keyframe.
      const hopPhases = [
        {start:TIMING.takeoff,end:TIMING.apex,from:railY,to:apexY},
        {start:TIMING.apex,end:TIMING.land,from:apexY,to:targetY},
      ];
      hopPhases.forEach(({start,end,from,to}) => {
        for (let index = 1; index <= OWL.samples; index++) {
          const progress = index / OWL.samples;
          position(start + (end - start) * progress, targetX, from + (to - from) * smooth(progress));
        }
      });
      position(TIMING.settle, targetX, targetY);
      shape(TIMING.crouch);
      shape(TIMING.takeoff, rotation, OWL.crouchScale.x, OWL.crouchScale.y);
      shape(TIMING.apex, rotation, OWL.stretchScale.x, OWL.stretchScale.y);
      shape(TIMING.land, rotation, scale);
      shape(TIMING.impact, rotation, scale * OWL.impactScale.x, scale * OWL.impactScale.y);
      shape(TIMING.settle, rotation, scale);
      const letter = [
        {offset:0, opacity:1},
        {offset:TIMING.fadeLetter / TIMING.settle, opacity:1, easing:'cubic-bezier(.4, 0, .2, 1)'},
        {offset:TIMING.hideLetter / TIMING.settle, opacity:0},
        {offset:1, opacity:0},
      ];
      // Make room only as the larger owl replaces O, keeping normal word
      // spacing during the roll and avoiding layout shifts during the hop.
      const tail = [
        {offset:0, transform:'translateX(0)'},
        {offset:TIMING.fadeLetter / TIMING.settle, transform:'translateX(0)', easing:'cubic-bezier(.4, 0, .2, 1)'},
        {offset:TIMING.hideLetter / TIMING.settle, transform:`translateX(${tailShift}px)`},
        {offset:1, transform:`translateX(${tailShift}px)`},
      ];
      return {travel, body, letter, tail};
    }
    function syncPlayback() {
      if (!animations.length) return;
      if (reducedMotion.matches) {
        animations.forEach(animation => { animation.finish(); });
        return;
      }
      const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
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
      if (keepRollingSize) animations.push(scene.querySelector('[data-v5-word-tail]').animate(tracks.tail, options));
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
      const next = document.querySelector(`[data-v5-title-variant="${version}"]`);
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
          const headingFont = document.fonts.load('700 48px "Inter Display"', 'AI Teammate Owl')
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
    return Object.freeze({
      pause() { userPaused = true; syncPlayback(); },
      resume() { userPaused = false; syncPlayback(); },
      replay() {
        userPaused = false;
        animations.forEach(animation => { animation.currentTime = 0; });
        syncPlayback();
      },
    });
  }

  registerIntroduction('v5-text-only', '#626268');
  registerIntroduction('v5-text-only-black', '#191C1F');
  registerIntroduction('v5-text-only-silver', '#B7B9B7', {nativeAppearance:true});
  registerIntroduction('v5-text-only-yellow', '#D6C54D', {nativeAppearance:true, keepRollingSize:true});
  registerIntroduction('v5-text-only-yellow-small', '#D6C54D', {nativeAppearance:true});
  window.OwlIntroV5TextOnlyYellowJump = registerIntroduction('v5-text-only-yellow-jump', '#D6C54D', {nativeAppearance:true, motion:'jump'});
})();
