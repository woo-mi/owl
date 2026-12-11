(() => {
  'use strict';
  /* DORIDORI STORYBOARD — two clear side-to-side head shakes, then a pause
   *    0ms   look forward behind the laptop
   *  450ms   begin shaking the head
   *  800ms   turn the face to the right around its vertical axis
   * 1250ms   turn the face to the left
   * 1700ms   shake right once more, a little less
   * 2100ms   make a small left shake
   * 2500ms   settle back to the center
   * 5000ms   repeat after a calm pause
   */
  const TIMING = {start:450, right:800, left:1250, rightAgain:1700, leftAgain:2100, settle:2500, loop:5000};
  const HEAD = {angle:35, easing:'cubic-bezier(.45, 0, .35, 1)'};
  // Independent V2 copy: retain the original editable scene and center one
  // blue plush head behind the laptop. V2's image stays untouched.
  const prefix = 'intro-v2-one-owl';
  const fill = name => `url(#${prefix}-${name})`;
  const tile = (x, y, width, height, rotation, title, children) => `
    <g transform="translate(${x} ${y}) rotate(${rotation} ${width / 2} ${height / 2})">
      <rect width="${width}" height="${height}" rx="12.5" fill="${fill('tile')}" stroke="#78afff" stroke-width="1" filter="${fill('tile-shadow')}"/>
      <text x="15" y="24" fill="#062762" font-size="10" font-weight="700">${title}</text>
      ${children}
    </g>`;
  const taskRows = [0, 1, 2].map(index => {
    const y = 42 + index * 28.3;
    return `<g transform="translate(16 ${y})" stroke="${fill('blue')}" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect width="11.5" height="11.5" rx="1.2"/><path d="m3 5.7 2 2 3.7-4"/></g>
      <rect x="42.5" y="${y + 1}" width="${93.3 - index * 11.7}" height="5" rx="2.5" fill="${fill('blue')}"/>
      <rect x="42.5" y="${y + 11}" width="64.2" height="3.3" rx="1.65" fill="${fill('blue')}"/>`;
  }).join('');
  const insights = [0, 1, 2, 3, 4, 5].map(index => `<rect x="${16.7 + index * 17.5}" y="${70 - index * 7.5}" width="10.8" height="${7.5 + index * 7.5}" rx="2.5" fill="${fill('blue')}"/>`).join('');
  const calendar = `<g transform="translate(45 36)" fill="none" stroke="${fill('blue')}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><rect x="0" y="3" width="39" height="39" rx="4"/><path d="M10-2v10m19-10v10M0 14h39"/></g>
    ${[[56,58],[65,58],[74,58],[56,67],[65,67],[74,67]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${fill('blue')}"/>`).join('')}`;
  const reports = [110.8,93.3,75.8].map((width,index) => `<rect x="15" y="${35.8 + index * 12.5}" width="${width}" height="4.2" rx="2.1" fill="${fill('blue')}"/>`).join('')
    + [0,1,2].map(index => `<rect x="${116.7 + index * 8.3}" y="${90 - index * 9.2}" width="5.8" height="${9.2 + index * 9.2}" rx="1.6" fill="${fill('blue')}"/>`).join('');
  const servers = [0,1,2].map(index => `<g transform="translate(414.2 ${194.2 + index * 22.5})">
      <rect width="133.3" height="17.5" rx="4.2" fill="${fill('blue')}" stroke="#2497fa" stroke-width=".8" filter="${fill('rack-shadow')}"/>
      ${[0,1,2].map(dot => `<circle cx="${9.6 + dot * 7.5}" cy="8.75" r="1.25" fill="#e8f9ff"/>`).join('')}
      <rect x="31" y="7.5" width="64.2" height="2.5" rx="1.25" fill="#9ddfff"/>
    </g>`).join('');

  window.OwlIntroScreens ||= {};
  window.OwlIntroScreens['v2-one-owl'] = `
    <div class="owl-intro-content owl-intro-pen-content owl-intro-pen-v2">
      <div class="owl-intro-v2-motion-scene">
      <svg class="owl-intro-hero" viewBox="0 0 930 532" width="930" height="532" role="img" aria-labelledby="${prefix}-title" style="font-family:Inter,system-ui,sans-serif">
        <title id="${prefix}-title">One blue plush Owl gently shakes its head right and left behind a laptop, surrounded by tasks, insights, schedules, and reports</title>
        <defs>
          <linearGradient id="${prefix}-rainbow" x1="0" x2="1"><stop stop-color="#0075f4"/><stop offset=".22" stop-color="#0087e5"/><stop offset=".4" stop-color="#1bd82d"/><stop offset=".54" stop-color="#93cb00"/><stop offset=".68" stop-color="#ffb600"/><stop offset=".75" stop-color="#ff7300"/><stop offset=".84" stop-color="#fc0a71"/><stop offset="1" stop-color="#e90063"/></linearGradient>
          <linearGradient id="${prefix}-blue" x2="0" y2="1"><stop stop-color="#0099ff"/><stop offset="1" stop-color="#0062dc"/></linearGradient>
          <linearGradient id="${prefix}-tile" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".93"/><stop offset="1" stop-color="#e6f2ff" stop-opacity=".93"/></linearGradient>
          <linearGradient id="${prefix}-silver" x1=".05" y1="1" x2=".9" y2="0"><stop stop-color="#f4f6fa"/><stop offset=".42" stop-color="#c8ccd8"/><stop offset=".7" stop-color="#f1f2f7"/><stop offset="1" stop-color="#b7bdca"/></linearGradient>
          <linearGradient id="${prefix}-base" x2="1"><stop stop-color="#b9c3d4"/><stop offset=".24" stop-color="#f4f7fc"/><stop offset=".58" stop-color="#dce0eb"/><stop offset="1" stop-color="#adb7c9"/></linearGradient>
          <filter id="${prefix}-tile-shadow" x="-25%" y="-30%" width="150%" height="170%"><feDropShadow dx="0" dy="3.3" stdDeviation="3.3" flood-color="#639bcd" flood-opacity=".2"/></filter>
          <filter id="${prefix}-rack-shadow" x="-20%" y="-40%" width="140%" height="200%"><feDropShadow dx="0" dy="2.5" stdDeviation="1.25" flood-color="#327ab3" flood-opacity=".29"/></filter>
          <filter id="${prefix}-soft-shadow" x="-25%" y="-250%" width="150%" height="600%"><feGaussianBlur stdDeviation="7"/></filter>
        </defs>
        <text x="465" y="129" text-anchor="middle" font-size="114.35" font-weight="800" letter-spacing="-6.43" fill="${fill('rainbow')}">owls</text>
        ${tile(66.7,179.2,160.8,134.2,-3,'TASKS',taskRows)}
        ${tile(204.2,146.7,135,93.3,5,'INSIGHTS',insights)}
        ${tile(664.2,156.7,139.2,93.3,-7,'SCHEDULE',calendar)}
        ${tile(729.2,249.2,160,111.7,2,'REPORTS',reports)}
        ${servers}
        <ellipse cx="465" cy="474" rx="173" ry="13" fill="#8fa6cb" opacity=".22" filter="${fill('soft-shadow')}"/>
        <ellipse cx="465" cy="462" rx="95" ry="6" fill="#1385c9" opacity=".25" filter="${fill('soft-shadow')}"/>
        <foreignObject x="352.5" y="251" width="225" height="212.5">
          <div xmlns="http://www.w3.org/1999/xhtml" class="owl-intro-v2-yaw" data-v2-yaw>
            <img data-v2-single-owl src="assets/owl-soft-rounded-feathered-blue.png" width="225" height="212.5" alt="">
          </div>
        </foreignObject>
        <g transform="translate(325.4 375.8)">
          <g transform="scale(.833333)">
            <path d="M41 1h282q10 0 8 12l-18 94q-1 7-11 7h-277q-9 0-7-9l11-92q1-12 12-12z" fill="${fill('silver')}" stroke="#f7f9fe" stroke-width="1.5" filter="${fill('tile-shadow')}"/>
          </g>
          <g transform="translate(138.3 30)" fill="none" stroke="#005def" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="m17 2 3.3 9.7a2 2 0 0 0 1.3 1.3L31 16l-9.4 3.1a2 2 0 0 0-1.3 1.3L17 30l-3.1-9.6a2 2 0 0 0-1.3-1.3L3 16l9.6-3a2 2 0 0 0 1.3-1.3Z M31 0v7m-3.5-3.5h7"/><circle cx="5" cy="30" r="3"/>
          </g>
          <rect x="0" y="95" width="270" height="5.8" rx="1.7" fill="${fill('base')}" filter="${fill('rack-shadow')}"/>
          ${[0,1,2].map(index=>`<rect x="${4.2+index*5}" y="94.2" width="2.5" height="2.5" fill="#697a93"/>`).join('')}
        </g>
      </svg>
      <span data-v2-head-shake aria-hidden="true"></span>
      <button class="owl-intro-animation-control owl-intro-v2-motion-control" type="button" data-v2-motion-toggle data-paused="false" aria-label="Pause owl head shake" title="Pause animation">
        <svg class="animation-pause-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5v7m4-7v7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <svg class="animation-play-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2.5 5 3.5-5 3.5Z" fill="currentColor"/></svg>
      </button>
      </div>
      <h1 id="intro-title" tabindex="-1">AI teammates</h1>
      <p class="owl-intro-description">We are shipping with wisdom which is overlooking everything that is important to you.</p>
      <a class="owl-intro-continue" data-intro-continue href="?version=grok-style&amp;introVersion=v2-one-owl&amp;step=connections">Get started</a>
    </div>`;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let animation;
  let renderer;
  let paintRequest = 0;
  let userPaused = reducedMotion.matches;
  let pendingRender = false;
  const pose = (at, direction) => ({
    offset:at / TIMING.loop,
    transform:`rotateY(${direction * HEAD.angle}deg)`,
    easing:HEAD.easing,
  });
  const frames = [pose(0,0),pose(TIMING.start,0),pose(TIMING.right,1),pose(TIMING.left,-1),pose(TIMING.rightAgain,.75),pose(TIMING.leftAgain,-.45),pose(TIMING.settle,0),pose(TIMING.loop,0)];

  function paint() {
    paintRequest = 0;
    if (!scene || !renderer || !animation) return;
    const matrix = new DOMMatrix(getComputedStyle(scene.querySelector('[data-v2-head-shake]')).transform);
    renderer.setAngle(Math.atan2(-matrix.m13, matrix.m11) * 180 / Math.PI);
    if (animation.playState === 'running') paintRequest = requestAnimationFrame(paint);
  }
  function syncPlayback() {
    const paused = userPaused || document.hidden || document.body.dataset.flowStep !== 'intro';
    if (animation) paused ? animation.pause() : animation.play();
    cancelAnimationFrame(paintRequest);
    paint();
    const toggle = scene?.querySelector('[data-v2-motion-toggle]');
    if (!toggle) return;
    toggle.dataset.paused = String(userPaused);
    toggle.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} owl head shake`);
    toggle.title = `${userPaused ? 'Play' : 'Pause'} animation`;
  }
  function mount() {
    const next = document.querySelector('.owl-intro-v2-motion-scene');
    if (next !== scene) {
      animation?.cancel();
      renderer?.destroy();
      cancelAnimationFrame(paintRequest);
      animation = undefined;
      renderer = undefined;
      scene = next;
      userPaused = reducedMotion.matches;
      if (scene) {
        renderer = window.OwlIntroYaw.create(scene.querySelector('[data-v2-yaw]'), {width:225, height:212.5});
        const currentRenderer = renderer;
        renderer.ready.catch(() => {
          if (renderer !== currentRenderer) return;
          userPaused = true;
          syncPlayback();
        });
        animation = scene.querySelector('[data-v2-head-shake]').animate(frames,{duration:TIMING.loop,iterations:Infinity});
        scene.querySelector('[data-v2-motion-toggle]').addEventListener('click', () => {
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
  window.addEventListener('owl-intro:version-change',afterRender);
  window.addEventListener('owl-flow:change',afterRender);
  window.addEventListener('popstate',afterRender);
  document.addEventListener('visibilitychange',syncPlayback);
  reducedMotion.addEventListener('change', () => {
    userPaused = reducedMotion.matches;
    if (userPaused && animation) animation.currentTime = 0;
    syncPlayback();
  });
  document.addEventListener('DOMContentLoaded',afterRender,{once:true});
})();
