(() => {
  'use strict';

  const TIMING = {
    rest: 1200,  // Full neutral gap after every completed motion.
    blink: 1400,
    turn: 2400,
  };
  const MOTION = {
    easing: 'cubic-bezier(.45, 0, .55, 1)',
    closedEyeScale: 0.055,
    closeAt: 0.38,
    reopenAt: 0.62,
    yaw: 12,
    tilt: 7,
    shift: 1.5,
    perspective: 180,
  };
  const SEQUENCE = ['blink', 'right', 'left'];
  const mark = document.querySelector('#chief-profile .agent-profile-mark');
  if (!mark) return;
  let head, overlay, eyes;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let stage = 0;
  let timer = null;
  let animations = [];
  let generation = 0;
  let enabled = false;
  let pageActive = true;

  const messages = document.getElementById('messages');
  if (!messages) return;

  function canAnimate() {
    return pageActive && !document.hidden && !reducedMotion.matches && !!overlay && eyes.length === 2
      && !messages.classList.contains('is-animation-paused')
      && !!messages.querySelector('.bubble-work-status:not([hidden])');
  }
  function neutralize() {
    clearTimeout(timer);
    timer = null;
    animations.forEach(animation => animation.cancel());
    animations = [];
    overlay.style.opacity = '0';
    head.dataset.motion = 'rest';
  }
  function queueNext() {
    timer = setTimeout(play, TIMING.rest);
  }
  async function play() {
    timer = null;
    if (!canAnimate()) { sync(); return; }
    const token = generation;
    const motion = SEQUENCE[stage];
    head.dataset.motion = motion;
    if (motion === 'blink') {
      overlay.style.opacity = '1';
      const frames = [
        { transform: 'scaleY(1)', offset: 0 },
        { transform: `scaleY(${MOTION.closedEyeScale})`, offset: MOTION.closeAt },
        { transform: `scaleY(${MOTION.closedEyeScale})`, offset: MOTION.reopenAt },
        { transform: 'scaleY(1)', offset: 1 },
      ];
      animations = eyes.map(eye => eye.animate(frames, { duration: TIMING.blink, easing: MOTION.easing }));
    } else {
      const direction = motion === 'right' ? 1 : -1;
      const neutral = `perspective(${MOTION.perspective}px) translateX(0px) rotateY(0deg) rotateZ(0deg)`;
      const turned = `perspective(${MOTION.perspective}px) translateX(${direction * MOTION.shift}px) rotateY(${direction * MOTION.yaw}deg) rotateZ(${direction * MOTION.tilt}deg)`;
      animations = [head.animate([
        { transform: neutral, offset: 0 },
        { transform: turned, offset: MOTION.closeAt },
        { transform: turned, offset: MOTION.reopenAt },
        { transform: neutral, offset: 1 },
      ], { duration: TIMING.turn, easing: MOTION.easing })];
    }
    try {
      await Promise.all(animations.map(animation => animation.finished));
    } catch {
      return; // Interaction, hiding, or reduced motion canceled this sequence.
    }
    if (token !== generation) return;
    neutralize();
    stage = (stage + 1) % SEQUENCE.length;
    if (canAnimate()) queueNext();
    else sync();
  }
  function sync() {
    const next = canAnimate();
    if (next === enabled) return;
    enabled = next;
    generation += 1;
    neutralize();
    if (enabled) queueNext();
  }
  // Workspace identity changes can replace the avatar, including custom artwork.
  function bindAvatar() {
    if (enabled) {
      generation += 1;
      neutralize();
      enabled = false;
    }
    head = mark.querySelector('.pet-head');
    overlay = head?.querySelector('.pet-blink-overlay');
    eyes = [...mark.querySelectorAll('.pet-blink-eye')];
    stage = 0;
    sync();
  }
  new MutationObserver(bindAvatar).observe(mark, { childList: true });
  // The last progress row stays mounted after scripted playback finishes.
  new MutationObserver(sync).observe(messages, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'],
  });
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);
  window.addEventListener('pagehide', () => { pageActive = false; sync(); });
  window.addEventListener('pageshow', () => { pageActive = true; sync(); });
  bindAvatar();
})();
