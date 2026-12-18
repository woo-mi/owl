/* ─────────────────────────────────────────────────────────
 * ANIMATION STORYBOARD — launch tile click
 *
 *    0ms   selected tile gently presses, scale 1 → 0.975 → 1
 *  120ms   suggestions fade out and lift 8px
 *  300ms   goal heading and description fade in
 *  560ms   adoption row appears
 *  840ms   interfaces row appears
 * 1120ms   renewals row appears
 * 1500ms   all rows rest; progress values and fills stay fixed
 * ───────────────────────────────────────────────────────── */
(() => {
  'use strict';

  const TIMING = {
    pressDuration:   160, // selected tile feedback
    suggestionsExit: 120, // delay before the grid leaves
    exitDuration:    180, // grid fade, ending at 300ms
    headingDuration: 260, // heading arrival after the grid leaves
    rowsEnter:       260, // first row, relative to overview arrival
    rowStagger:      280, // interval between successive rows
    rowDuration:     380, // each row settles into place
  };
  const MOTION = {
    pressedScale: 0.975,
    gridOffsetY: -8,
    headingOffsetY: 6,
    rowOffsetY: 12,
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

  function cancelAnimations() {
    generation += 1;
    animations.forEach(animation => animation.cancel());
    animations.clear();
  }

  function cleanup() {
    cancelAnimations();
    activeScene = null;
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
  }

  function mount() {
    const scene = view.querySelector('[data-goal-demo]');
    if (!scene || view.hidden || document.body.dataset.flowStep !== 'intro') {
      cleanup();
      return;
    }
    if (scene !== activeScene) reset(scene);
  }

  function animate(element, keyframes, options) {
    const animation = element.animate(keyframes, {...options, easing:MOTION.easing});
    animations.add(animation);
    // A route change or Back can cancel any stage of the sequence.
    animation.finished.catch(() => {});
    if (document.hidden) animation.pause();
    return animation;
  }

  function revealOverview(scene) {
    scene.querySelector('[data-goal-tiles]').hidden = true;
    scene.querySelector('[data-goal-overview]').hidden = false;
    scene.querySelector('[data-goal-back]').hidden = false;
    scene.querySelector('#owl-goal-demo-title').focus({preventScroll:true});
  }

  function complete(scene) {
    scene.dataset.stage = '3';
    scene.removeAttribute('aria-busy');
    scene.querySelector('[data-goal-status]').textContent = 'Tommy’s three goals are ready.';
  }

  function showImmediately(scene) {
    cancelAnimations();
    revealOverview(scene);
    complete(scene);
  }

  async function showGoals(scene) {
    if (scene !== activeScene || scene.dataset.stage !== '0') return;
    scene.dataset.stage = '1';
    scene.setAttribute('aria-busy', 'true');
    const panel = scene.querySelector('.owl-goal-demo-panel');
    panel.style.minHeight = `${panel.getBoundingClientRect().height}px`;
    const launch = scene.querySelector('[data-goal-launch]');
    launch.disabled = true;
    if (reducedMotion.matches) {
      showImmediately(scene);
      return;
    }
    const currentGeneration = generation;
    const stillCurrent = () => activeScene === scene && scene.isConnected && generation === currentGeneration;
    animate(launch, [
      {transform:'scale(1)'},
      {transform:`scale(${MOTION.pressedScale})`},
      {transform:'scale(1)'},
    ], {duration:TIMING.pressDuration});
    const exit = animate(scene.querySelector('[data-goal-tiles]'), [
      {opacity:1, transform:'translateY(0)'},
      {opacity:0, transform:`translateY(${MOTION.gridOffsetY}px)`},
    ], {delay:TIMING.suggestionsExit, duration:TIMING.exitDuration, fill:'forwards'});
    try {
      await exit.finished;
      if (!stillCurrent()) return;
      scene.dataset.stage = '2';
      revealOverview(scene);
      const heading = animate(scene.querySelector('.owl-goal-demo-heading'), [
        {opacity:0, transform:`translateY(${MOTION.headingOffsetY}px)`},
        {opacity:1, transform:'translateY(0)'},
      ], {duration:TIMING.headingDuration, fill:'backwards'});
      const rows = [...scene.querySelectorAll('[data-goal-row]')].map((row, index) => animate(row, [
        {opacity:0, transform:`translateY(${MOTION.rowOffsetY}px)`},
        {opacity:1, transform:'translateY(0)'},
      ], {delay:TIMING.rowsEnter + index * TIMING.rowStagger, duration:TIMING.rowDuration, fill:'backwards'}));
      await Promise.all([heading.finished, ...rows.map(animation => animation.finished)]);
      if (stillCurrent()) complete(scene);
    } catch (error) {
      if (stillCurrent()) showImmediately(scene);
    }
  }

  view.addEventListener('click', event => {
    const launch = event.target.closest('[data-goal-launch]');
    const back = event.target.closest('[data-goal-back]');
    if (launch && view.contains(launch)) showGoals(launch.closest('[data-goal-demo]'));
    if (back && view.contains(back)) reset(back.closest('[data-goal-demo]'), true);
  });
  window.addEventListener('owl-intro:before-render', cleanup);
  ['owl-intro:version-change', 'owl-intro:screen-change', 'popstate'].forEach(event => {
    window.addEventListener(event, () => queueMicrotask(mount));
  });
  new MutationObserver(mount).observe(view, {childList:true, attributes:true, attributeFilter:['hidden']});
  document.addEventListener('visibilitychange', () => {
    animations.forEach(animation => {
      if (document.hidden && animation.playState === 'running') animation.pause();
      else if (!document.hidden && animation.playState === 'paused') animation.play();
    });
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && activeScene && ['1', '2'].includes(activeScene.dataset.stage)) showImmediately(activeScene);
  });
  document.addEventListener('DOMContentLoaded', mount, {once:true});
  queueMicrotask(mount);
})();
