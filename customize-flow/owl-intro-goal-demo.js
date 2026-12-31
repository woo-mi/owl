/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — repeating goal preview
 *
 *    0ms   hold the neutral suggestions grid
 * 1600ms   cursor moves onto the launch card
 * 2020ms   card and icon turn blue on hover
 * 2320ms   automatically press the card, scale 1 → 0.975 → 1
 * 2440ms   suggestions fade out and lift 8px
 * 2620ms   goal heading and description fade in
 * 2880ms   rows appear in order (280ms apart)
 *          each fill grows left → right, to its reference length
 * 4160ms   hold the completed goals and their original values
 * 6760ms   goals fade out
 * 7020ms   suggestions return
 * 7280ms   repeat the sequence
 * ───────────────────────────────────────────────────────── */
(() => {
  'use strict';

  const TIMING = {
    tilesHold:      1600, // time to read the suggestions
    pointerDuration: 420, // visible automatic cursor approach
    hoverHold:        300, // show the highlight before the automatic click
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

  // Exact cursor paths from the third-screen workflow artwork.
  const cursorIcon = '<svg viewBox="0 0 36 38" aria-hidden="true"><path d="M3 2l28 11q4 2-1 6l-11 3-5 12q-2 4-5-2z" fill="#1E86FC"/><path d="M3.548 .604l28 11q.016 .006 .032 .012 .015 .007 .03 .014 .016 .007 .031 .014 .015 .007 .03 .014 1.34 .67 1.995 1.607 .388 .553 .531 1.184 .144 .631 .033 1.298-.188 1.128-1.113 2.305-.795 1.011-2.18 2.119-.06 .048-.124 .09-.065 .041-.133 .076-.068 .035-.14 .062-.071 .028-.145 .048l-11 3-.395-1.447 1.385 .577-5 12q-.005 .012-.011 .024-.005 .012-.01 .023-.005 .012-.011 .024-.006 .011-.011 .023-.679 1.356-1.572 1.952-.589 .393-1.254 .463-.666 .07-1.323-.193-.999-.4-1.935-1.591-.782-.995-1.6-2.631-.022-.045-.041-.091-.02-.046-.036-.093-.016-.047-.029-.096-.013-.048-.023-.097l-6-30q-.058-.292 0-.585 .057-.293 .223-.541 .165-.248 .413-.414 .248-.166 .541-.225 .105-.021 .212-.027 .108-.006 .215 .004 .106 .009 .211 .034 .105 .025 .204 .064zM2.452 3.396l.548-1.396 1.471-.294 6 30-1.471 .294 1.342-.671q.682 1.364 1.275 2.119 .253 .322 .469 .507 .139 .12 .221 .152l.001 .001q-.009-.003-.021-.005-.04-.006-.085-.001-.044 .005-.08 .019-.011 .004-.019 .007-.001 .001-.001 .001 .001-.001 .003-.002 .077-.051 .192-.2 .177-.229 .361-.598l1.342 .671-1.385-.577 5-12q.066-.158 .166-.297 .1-.139 .229-.253 .128-.113 .279-.194 .151-.081 .316-.126l11-3 .395 1.447-.937-1.171q1.115-.892 1.695-1.631 .25-.318 .385-.588 .102-.204 .127-.357 .014-.083 .002-.139-.013-.057-.063-.129-.091-.129-.274-.272-.241-.189-.606-.371l.671-1.342-.548 1.396z" fill="#fff"/></svg>';

  function render() {
    return `<figure class="owl-intro-claude-artwork owl-goal-demo" data-goal-demo data-stage="0" aria-label="Choose a starting goal and preview Owl’s goals">
      <div class="owl-goal-demo-panel">
        <div class="owl-goal-demo-tiles" data-goal-tiles>
          ${TILES.map(tile => `<div class="owl-goal-demo-cell">
            <${tile.launch ? 'button' : 'article'} class="owl-goal-demo-tile${tile.launch ? ' owl-goal-demo-launch' : ''}"${tile.launch ? ' type="button" data-goal-launch aria-label="Get the launch review ready" aria-describedby="owl-goal-launch-description" aria-controls="owl-goal-overview"' : ''}>
              <span class="owl-goal-demo-icon">${targetIcon}</span>
              <div><h3>${tile.title}</h3><p${tile.launch ? ' id="owl-goal-launch-description"' : ''}>${tile.description}</p></div>
              ${tile.launch ? `<span class="owl-goal-demo-pointer" data-goal-pointer aria-hidden="true">${cursorIcon}</span>` : ''}
            </${tile.launch ? 'button' : 'article'}>
          </div>`).join('')}
        </div>
        <section class="owl-goal-demo-overview" id="owl-goal-overview" data-goal-overview aria-labelledby="owl-goal-demo-title" hidden>
          <header class="owl-goal-demo-heading">
            <h2 id="owl-goal-demo-title" tabindex="-1">What Owl is working towards</h2>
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
      <span class="owl-goal-demo-status" role="status" data-goal-status></span>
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
  const playbackPaused = () => userPaused || Boolean(window.OwlIntroPlayback?.isPaused());
  const reduceMotion = () => reducedMotion.matches && !window.OwlIntroPlayback?.allowsMotion();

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
      activeScene.dataset.playback = playbackPaused() ? 'paused' : 'playing';
    }
    animations.forEach(animation => {
      if ((document.hidden || playbackPaused()) && animation.playState === 'running') animation.pause();
      else if (!document.hidden && !playbackPaused() && animation.playState === 'paused') animation.play();
    });
  }

  function reset(scene) {
    cancelAnimations();
    activeScene = scene;
    scene.dataset.stage = '0';
    scene.removeAttribute('aria-busy');
    scene.querySelector('.owl-goal-demo-panel').style.removeProperty('min-height');
    scene.querySelector('[data-goal-tiles]').hidden = false;
    scene.querySelector('[data-goal-overview]').hidden = true;
    scene.querySelector('[data-goal-launch]').disabled = false;
    scene.querySelector('[data-goal-launch]').classList.remove('is-hovered');
    scene.querySelector('[data-goal-status]').textContent = '';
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
      userPaused = reduceMotion();
      reset(scene);
      if (!playbackPaused()) startLoop(scene);
    }
  }

  function animate(element, keyframes, options) {
    const animation = element.animate(keyframes, {...options, easing:MOTION.easing});
    animations.add(animation);
    animation.finished.catch(() => {});
    if (document.hidden || playbackPaused()) animation.pause();
    return animation;
  }

  // Empty keyframes are a pausable clock, without changing any element styles.
  const hold = (scene, duration) => animate(scene, [], {duration}).finished;

  function revealOverview(scene, automatic) {
    scene.querySelector('[data-goal-tiles]').hidden = true;
    scene.querySelector('[data-goal-overview]').hidden = false;
    if (!automatic) scene.querySelector('#owl-goal-demo-title').focus({preventScroll:true});
  }

  function complete(scene, automatic) {
    scene.dataset.stage = '3';
    scene.removeAttribute('aria-busy');
    if (!automatic) scene.querySelector('[data-goal-status]').textContent = 'Owl’s three goals are ready.';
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
    panel.style.minHeight = `${panel.offsetHeight}px`;
    const launch = scene.querySelector('[data-goal-launch]');
    launch.disabled = true;
    if (reduceMotion()) {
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
      launch.classList.add('is-hovered');
      if (automatic) {
        await hold(scene, TIMING.hoverHold);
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
        if (!reduceMotion()) await animate(scene.querySelector('[data-goal-overview]'), [
          {opacity:1}, {opacity:0},
        ], {duration:TIMING.returnDuration, fill:'forwards'}).finished;
        if (!stillCurrent()) return;
        reset(scene);
        if (!reduceMotion()) await animate(scene.querySelector('[data-goal-tiles]'), [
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
      userPaused = reduceMotion() || scene.contains(document.activeElement);
      syncPlayback();
      if (!userPaused) startLoop(scene);
    }
  }

  view.addEventListener('click', event => {
    const launch = event.target.closest('[data-goal-launch]');
    if (launch && view.contains(launch)) {
      const scene = launch.closest('[data-goal-demo]');
      if (window.OwlIntroPlayback?.isPaused()) window.OwlIntroPlayback.setPaused(false);
      if (event.detail === 0 || userPaused || reduceMotion()) manualLaunch(scene);
      else startLoop(scene, true);
    }
  });
  view.addEventListener('focusin', event => {
    if (loopActive && activeScene?.contains(event.target) && event.target.matches(':focus-visible') && event.target.closest('.owl-goal-demo-panel')) {
      userPaused = true;
      syncPlayback();
    }
  });
  view.addEventListener('focusout', event => {
    const scene = event.target.closest('[data-goal-demo]');
    if (!scene) return;
    queueMicrotask(() => {
      if (scene !== activeScene || reduceMotion() || scene.contains(document.activeElement)) return;
      userPaused = false;
      syncPlayback();
      if (!loopActive && !['1', '2'].includes(scene.dataset.stage)) startLoop(scene);
    });
  });
  window.addEventListener('owl-intro:before-render', cleanup);
  ['owl-intro:version-change', 'owl-intro:screen-change', 'popstate'].forEach(event => {
    window.addEventListener(event, () => queueMicrotask(mount));
  });
  new MutationObserver(mount).observe(view, {childList:true, attributes:true, attributeFilter:['hidden']});
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('owl-intro:playback-change', () => {
    if (!window.OwlIntroPlayback.isPaused()) userPaused = false;
    syncPlayback();
    if (activeScene && !playbackPaused() && !loopActive && !['1', '2'].includes(activeScene.dataset.stage)) startLoop(activeScene);
  });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) {
      userPaused = false;
      if (activeScene) startLoop(activeScene);
      return;
    }
    userPaused = true;
    stopLoop();
    if (activeScene && activeScene.dataset.stage !== '0') showImmediately(activeScene, true);
    else cancelAnimations();
    syncPlayback();
  });
  document.addEventListener('DOMContentLoaded', mount, {once:true});
  queueMicrotask(mount);
})();
