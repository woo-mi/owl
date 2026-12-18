/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — repeating goal preview
 *
 *    0ms   hold the suggestions grid
 * 1600ms   cursor moves onto the blue launch card
 * 2020ms   automatically press the card, scale 1 → 0.975 → 1
 * 2140ms   suggestions fade out and lift 8px
 * 2320ms   goal heading and description fade in
 * 2580ms   rows appear in order (280ms apart)
 *          each fill grows left → right, to its reference length
 * 3860ms   hold the completed goals and their original values
 * 6460ms   goals fade out
 * 6720ms   suggestions return
 * 6980ms   repeat the sequence
 * ───────────────────────────────────────────────────────── */
(() => {
  'use strict';

  const TIMING = {
    tilesHold:      1600, // time to read the suggestions
    pointerDuration: 420, // visible automatic cursor approach
    pressDuration:   160, // selected tile feedback
    suggestionsExit: 120, // delay before the grid leaves
    exitDuration:    180, // grid fade, ending at 300ms
    headingDuration: 260, // heading arrival after the grid leaves
    rowsEnter:       260, // first row, relative to overview arrival
    rowStagger:      280, // interval between successive rows
    rowDuration:     380, // each row settles into place
    fillOffset:      120, // fill starts after its row begins entering
    fillDuration:    600, // left-to-right fill to the reference width
    goalsHold:      2600, // time to read the finished goals
    returnDuration:  260, // crossfade back to suggestions
  };
  const MOTION = {
    pressedScale: 0.975,
    gridOffsetY: -8,
    headingOffsetY: 6,
    rowOffsetY: 12,
    pointerOffset: 18,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  };
  const TILES = [
    {title:'Morning brief', description:'Today’s commitments, priorities and follow-ups.'},
    {title:'Catch missed follow-ups', description:'Commitments and action items worth revisiting.'},
    {title:'Close the loop on feedback', description:'Turn review feedback into a clear pilot plan.'},
    {title:'Get the launch review ready', description:'Bring positioning, demo readiness and owners.', launch:true},
  ];
  const GOALS = [
    {name:'Consistent customer adoption reporting', color:'#279542', value:'38 days', target:'30', baseline:'from 45 days', fill:57, accessible:'38 days, target 30 days, from 45 days'},
    {name:'Clearer product interfaces', color:'#ba6300', value:'74%', target:'90', baseline:'from 71%', fill:36, accessible:'74 percent, target 90 percent, from 71 percent'},
    {name:'Protect upcoming renewals', color:'#ea0028', value:'-', target:'-', baseline:'No baseline', fill:2, accessible:'No current value or target. No baseline'},
  ];
  const targetIcon = '<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';

  function render() {
    return `<figure class="owl-intro-claude-artwork owl-goal-demo" data-goal-demo data-stage="0" aria-label="Choose a starting goal and preview Tommy’s goals">
      <div class="owl-goal-demo-panel">
        <div class="owl-goal-demo-tiles" data-goal-tiles>
          ${TILES.map(tile => `<div class="owl-goal-demo-cell">
            <${tile.launch ? 'button' : 'article'} class="owl-goal-demo-tile${tile.launch ? ' owl-goal-demo-launch' : ''}"${tile.launch ? ' type="button" data-goal-launch aria-label="Get the launch review ready" aria-describedby="owl-goal-launch-description" aria-controls="owl-goal-overview"' : ''}>
              <span class="owl-goal-demo-icon">${targetIcon}</span>
              <div><h3>${tile.title}</h3><p${tile.launch ? ' id="owl-goal-launch-description"' : ''}>${tile.description}</p></div>
              ${tile.launch ? '<span class="owl-goal-demo-pointer" data-goal-pointer aria-hidden="true"><svg viewBox="0 0 28 32" fill="white" stroke="#242424" stroke-width="1.5" stroke-linejoin="round"><path d="M4 2v22l6-6 5 11 5-2-5-11 9-1Z"/></svg></span>' : ''}
            </${tile.launch ? 'button' : 'article'}>
          </div>`).join('')}
        </div>
        <section class="owl-goal-demo-overview" id="owl-goal-overview" data-goal-overview aria-labelledby="owl-goal-demo-title" hidden>
          <header class="owl-goal-demo-heading">
            <h2 id="owl-goal-demo-title" tabindex="-1">What Tommy is working towards</h2>
            <p>Growing and keeping customers through stronger adoption, protected renewals, and wider sales coverage.</p>
          </header>
          <ol class="owl-goal-demo-rows">
            ${GOALS.map(goal => `<li class="owl-goal-demo-row" data-goal-row style="--goal-color:${goal.color};--goal-fill:${goal.fill}px">
              <div class="owl-goal-demo-label"><span class="owl-goal-demo-dotbox" aria-hidden="true"><span></span></span><span class="owl-goal-demo-name">${goal.name}</span></div>
              <div class="owl-goal-demo-progress" role="img" aria-label="${goal.accessible}">
                <span class="owl-goal-demo-current" aria-hidden="true">${goal.value}</span>
                <span class="owl-goal-demo-target" aria-hidden="true">${goal.target}</span>
                <span class="owl-goal-demo-track" aria-hidden="true"><span class="owl-goal-demo-fill"></span></span>
                <span class="owl-goal-demo-baseline" aria-hidden="true">${goal.baseline}</span>
              </div>
            </li>`).join('')}
          </ol>
        </section>
      </div>
      <div class="owl-goal-demo-controls">
        <button class="owl-goal-demo-playback" type="button" data-goal-playback aria-label="Pause goal animation"><span data-goal-playback-icon aria-hidden="true">Ⅱ</span><span data-goal-playback-label>Pause</span></button>
        <button class="owl-goal-demo-back" type="button" data-goal-back hidden><span aria-hidden="true">←</span> Back to suggestions</button>
        <span class="owl-goal-demo-status" role="status" data-goal-status></span>
      </div>
    </figure>`;
  }

  window.OwlIntroGoalDemo = {render};
  const view = document.querySelector('#intro-onboarding');
  if (!view) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  let activeScene = null;
  let generation = 0;
  let loopGeneration = 0;
  let loopActive = false;
  let userPaused = reducedMotion.matches;

  function cancelAnimations() {
    generation += 1;
    animations.forEach(animation => animation.cancel());
    animations.clear();
  }

  function stopLoop() {
    loopGeneration += 1;
    loopActive = false;
  }

  function cleanup() {
    stopLoop();
    cancelAnimations();
    activeScene = null;
  }

  function syncPlayback() {
    if (activeScene) {
      const button = activeScene.querySelector('[data-goal-playback]');
      button.setAttribute('aria-label', `${userPaused ? 'Play' : 'Pause'} goal animation`);
      button.querySelector('[data-goal-playback-label]').textContent = userPaused ? 'Play' : 'Pause';
      button.querySelector('[data-goal-playback-icon]').textContent = userPaused ? '▶' : 'Ⅱ';
      activeScene.dataset.playback = userPaused ? 'paused' : 'playing';
    }
    animations.forEach(animation => {
      if ((document.hidden || userPaused) && animation.playState === 'running') animation.pause();
      else if (!document.hidden && !userPaused && animation.playState === 'paused') animation.play();
    });
  }

  function reset(scene, focus = false) {
    cancelAnimations();
    activeScene = scene;
    scene.dataset.stage = '0';
    scene.removeAttribute('aria-busy');
    scene.querySelector('.owl-goal-demo-panel').style.removeProperty('min-height');
    scene.querySelector('[data-goal-tiles]').hidden = false;
    scene.querySelector('[data-goal-overview]').hidden = true;
    scene.querySelector('[data-goal-back]').hidden = true;
    scene.querySelector('[data-goal-launch]').disabled = false;
    scene.querySelector('[data-goal-status]').textContent = '';
    if (focus) scene.querySelector('[data-goal-launch]').focus({preventScroll:true});
    syncPlayback();
  }

  function mount() {
    const scene = view.querySelector('[data-goal-demo]');
    if (!scene || view.hidden || document.body.dataset.flowStep !== 'intro') {
      cleanup();
      return;
    }
    if (scene !== activeScene) {
      cleanup();
      reset(scene);
      if (!userPaused) startLoop(scene);
    }
  }

  function animate(element, keyframes, options) {
    const animation = element.animate(keyframes, {...options, easing:MOTION.easing});
    animations.add(animation);
    animation.finished.catch(() => {});
    if (document.hidden || userPaused) animation.pause();
    return animation;
  }

  // Empty keyframes are a pausable clock, without changing any element styles.
  const hold = (scene, duration) => animate(scene, [], {duration}).finished;

  function revealOverview(scene, automatic) {
    scene.querySelector('[data-goal-tiles]').hidden = true;
    scene.querySelector('[data-goal-overview]').hidden = false;
    scene.querySelector('[data-goal-back]').hidden = false;
    if (!automatic) scene.querySelector('#owl-goal-demo-title').focus({preventScroll:true});
  }

  function complete(scene, automatic) {
    scene.dataset.stage = '3';
    scene.removeAttribute('aria-busy');
    if (!automatic) scene.querySelector('[data-goal-status]').textContent = 'Tommy’s three goals are ready.';
  }

  function showImmediately(scene, automatic) {
    cancelAnimations();
    revealOverview(scene, automatic);
    complete(scene, automatic);
  }

  async function showGoals(scene, automatic = false) {
    if (scene !== activeScene || scene.dataset.stage !== '0') return;
    scene.dataset.stage = '1';
    scene.setAttribute('aria-busy', 'true');
    const panel = scene.querySelector('.owl-goal-demo-panel');
    panel.style.minHeight = `${panel.getBoundingClientRect().height}px`;
    const launch = scene.querySelector('[data-goal-launch]');
    launch.disabled = true;
    if (reducedMotion.matches) {
      showImmediately(scene, automatic);
      return;
    }
    const currentGeneration = generation;
    const stillCurrent = () => activeScene === scene && scene.isConnected && generation === currentGeneration;
    try {
      if (automatic) {
        const pointer = animate(scene.querySelector('[data-goal-pointer]'), [
          {opacity:0, transform:`translate(${MOTION.pointerOffset}px, ${MOTION.pointerOffset}px)`},
          {opacity:1, transform:'translate(0, 0)'},
        ], {duration:TIMING.pointerDuration, fill:'forwards'});
        await pointer.finished;
        if (!stillCurrent()) return;
      }
      animate(launch, [
        {transform:'scale(1)'},
        {transform:`scale(${MOTION.pressedScale})`},
        {transform:'scale(1)'},
      ], {duration:TIMING.pressDuration});
      const exit = animate(scene.querySelector('[data-goal-tiles]'), [
        {opacity:1, transform:'translateY(0)'},
        {opacity:0, transform:`translateY(${MOTION.gridOffsetY}px)`},
      ], {delay:TIMING.suggestionsExit, duration:TIMING.exitDuration, fill:'forwards'});
      await exit.finished;
      if (!stillCurrent()) return;
      scene.dataset.stage = '2';
      revealOverview(scene, automatic);
      const heading = animate(scene.querySelector('.owl-goal-demo-heading'), [
        {opacity:0, transform:`translateY(${MOTION.headingOffsetY}px)`},
        {opacity:1, transform:'translateY(0)'},
      ], {duration:TIMING.headingDuration, fill:'backwards'});
      const arrivals = [...scene.querySelectorAll('[data-goal-row]')].flatMap((row, index) => {
        const delay = TIMING.rowsEnter + index * TIMING.rowStagger;
        const arrival = animate(row, [
          {opacity:0, transform:`translateY(${MOTION.rowOffsetY}px)`},
          {opacity:1, transform:'translateY(0)'},
        ], {delay, duration:TIMING.rowDuration, fill:'backwards'});
        const fill = animate(row.querySelector('.owl-goal-demo-fill'), [
          {transform:'scaleX(0)'},
          {transform:'scaleX(1)'},
        ], {delay:delay + TIMING.fillOffset, duration:TIMING.fillDuration, fill:'backwards'});
        return [arrival, fill];
      });
      await Promise.all([heading.finished, ...arrivals.map(animation => animation.finished)]);
      if (stillCurrent()) complete(scene, automatic);
    } catch (error) {
      if (stillCurrent()) showImmediately(scene, automatic);
    }
  }

  async function startLoop(scene, skipFirstHold = false) {
    stopLoop();
    reset(scene);
    const thisLoop = loopGeneration;
    loopActive = true;
    const stillCurrent = () => activeScene === scene && scene.isConnected && loopGeneration === thisLoop;
    try {
      while (stillCurrent()) {
        if (!skipFirstHold) await hold(scene, TIMING.tilesHold);
        skipFirstHold = false;
        if (!stillCurrent()) return;
        await showGoals(scene, true);
        if (!stillCurrent()) return;
        await hold(scene, TIMING.goalsHold);
        if (!stillCurrent()) return;
        scene.dataset.stage = '4';
        if (!reducedMotion.matches) await animate(scene.querySelector('[data-goal-overview]'), [
          {opacity:1}, {opacity:0},
        ], {duration:TIMING.returnDuration, fill:'forwards'}).finished;
        if (!stillCurrent()) return;
        reset(scene);
        if (!reducedMotion.matches) await animate(scene.querySelector('[data-goal-tiles]'), [
          {opacity:0}, {opacity:1},
        ], {duration:TIMING.returnDuration, fill:'backwards'}).finished;
      }
    } catch (error) {
      // Navigation or a deliberate manual action canceled the current loop.
    } finally {
      if (loopGeneration === thisLoop) loopActive = false;
    }
  }

  async function manualLaunch(scene) {
    stopLoop();
    reset(scene);
    userPaused = false;
    syncPlayback();
    const completion = showGoals(scene, false);
    const currentGeneration = generation;
    await completion;
    if (activeScene === scene && generation === currentGeneration) {
      userPaused = true;
      syncPlayback();
    }
  }

  view.addEventListener('click', event => {
    const launch = event.target.closest('[data-goal-launch]');
    const back = event.target.closest('[data-goal-back]');
    const playback = event.target.closest('[data-goal-playback]');
    if (launch && view.contains(launch)) {
      const scene = launch.closest('[data-goal-demo]');
      if (event.detail === 0 || userPaused || reducedMotion.matches) manualLaunch(scene);
      else startLoop(scene, true);
    }
    if (back && view.contains(back)) {
      stopLoop();
      userPaused = true;
      reset(back.closest('[data-goal-demo]'), true);
    }
    if (playback && activeScene?.contains(playback)) {
      userPaused = !userPaused;
      syncPlayback();
      if (!userPaused && !loopActive && !['1', '2'].includes(activeScene.dataset.stage)) startLoop(activeScene);
    }
  });
  view.addEventListener('focusin', event => {
    if (loopActive && activeScene?.contains(event.target) && event.target.matches(':focus-visible') && event.target.closest('.owl-goal-demo-panel, [data-goal-back]')) {
      userPaused = true;
      syncPlayback();
    }
  });
  window.addEventListener('owl-intro:before-render', cleanup);
  ['owl-intro:version-change', 'owl-intro:screen-change', 'popstate'].forEach(event => {
    window.addEventListener(event, () => queueMicrotask(mount));
  });
  new MutationObserver(mount).observe(view, {childList:true, attributes:true, attributeFilter:['hidden']});
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    userPaused = true;
    stopLoop();
    if (activeScene && activeScene.dataset.stage !== '0') showImmediately(activeScene, true);
    else cancelAnimations();
    syncPlayback();
  });
  document.addEventListener('DOMContentLoaded', mount, {once:true});
  queueMicrotask(mount);
})();
