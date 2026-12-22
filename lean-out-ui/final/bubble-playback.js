/*
 * ANIMATION STORYBOARD — automatic, once per fresh conversation
 *    0ms   hide upcoming bubbles; show the three-dot typing indicator
 *  900ms   first bubble and its date rise together and settle from scale .96 → 1
 *  560ms   existing messages glide upward when the next bubble needs space
 * +700ms   pause after each arrival, then type for 1300–1700ms
 *          normal bubbles arrive about two seconds apart
 * +850ms   after a reacted-to message, its emoji pops in separately
 * +650ms   emoji bounces and tilts into place, then stays for another 1500ms
 * +650ms   curved connector draws toward the reply, then holds for 400ms
 *          only then does the next reply begin typing and arrive
 *          follow new messages until the reader scrolls back
 */
(() => {
  'use strict';
  const TIMING = Object.freeze({
    firstArrival: 900,     // Initial typing pause.
    afterArrival: 700,     // Combined with typing, approximately two seconds per bubble.
    typingMinimum: 1300,   // Short assistant messages.
    typingMaximum: 1700,   // Slightly more reading time for longer report bubbles.
    characterDelay: 1.2,   // Extra milliseconds per character.
    userArrival: 1300,     // Blue outgoing bubbles follow the same two-second pace.
    previewArrival: 1000,  // Links and cards follow their message.
    entrance: 360,         // Soft iMessage-style rise and settle.
    layoutShift: 560,      // Make room smoothly while the short chat grows upward.
    spaceBeforeEntrance: 320, // Let existing bubbles clear the incoming message.
    reactionDelay: 850,    // Let the message arrive before its reaction.
    reactionEntrance: 650, // A separate tapback-style bounce and tilt.
    reactionHold: 1500,    // Keep the settled emoji in view before continuing.
    connectorEntrance: 650, // Draw the curved thread line after its emoji.
    connectorHold: 400,    // Give the completed connector its own moment.
    reply: 2000           // Typing pause for a locally generated reply.
  });
  const BUBBLE = Object.freeze({ offsetY: 14, initialScale: .96, settleY: -1, settleScale: 1.005 });
  const REACTION = Object.freeze({ initialScale: .22, offsetY: 8, initialTilt: -14, overshoot: 1.22, overshootTilt: 8, settleScale: .94, settleTilt: -4 });
  // A timeline message can contain several bubbles and cards. Reveal the
  // complete message once, while keeping standalone context and dates in order.
  const UNITS = '.pen-bubble, .unfurl-user-turn, .unfurl-block, .unfurl-thread-cue, .timeline-message, .timeline-link-chip, .timeline-card, .timeline-context, .timeline-reference, .timeline-date, .timeline-new';
  const WRAPPERS = '.pen-bubble-group, .unfurl-thread-detail, .timeline-section, .timeline-group';
  const OUTGOING = '.unfurl-user-turn, .user-message, .timeline-outgoing';
  const isAssistant = node => node.matches('.pen-bubble, .assistant-message') ||
    (node.matches('.timeline-message') && !node.matches(OUTGOING));

  function create({ messages, scroll, reducedMotion, onComplete, onReplay, initiallyPaused = false, allowMotionOverride = false }) {
    // Only the onboarding embed can opt into motion after an explicit Play.
    let motionAllowed = false;
    const shouldReduceMotion = () => reducedMotion.matches && !motionAllowed;
    const motionPreference = {
      get matches() { return shouldReduceMotion(); },
      addEventListener: (...args) => reducedMotion.addEventListener(...args)
    };
    let sequence = null;
    let continuation = false;
    let timer = 0;
    let pendingStep = null;
    let pendingDelay = 0;
    let deadline = 0;
    let paused = false;
    // The embed host can suspend the entire scripted conversation, including
    // the finish/hold transitions between its welcome and automatic replies.
    let externallyPaused = initiallyPaused;
    const isPaused = () => paused || externallyPaused;
    const getState = () => ({
      active: Boolean(sequence || continuation),
      paused: isPaused(),
      reducedMotion: reducedMotion.matches
    });
    const scrollFollow = window.OwlScrollFollow.create({ scroll, reducedMotion: motionPreference });
    const accentAnimations = new Set();
    const layoutAnimations = new Map();
    const typing = document.createElement('div');
    typing.className = 'bubble-typing-group';
    typing.setAttribute('role', 'status');
    typing.setAttribute('aria-live', 'polite');
    typing.setAttribute('aria-atomic', 'true');
    const typingDots = document.createElement('div');
    typingDots.className = 'bubble-typing';
    typingDots.hidden = true;
    typingDots.setAttribute('aria-hidden', 'true');
    typingDots.innerHTML = '<span></span><span></span><span></span>';
    const workStatus = document.createElement('div');
    workStatus.className = 'bubble-work-status';
    workStatus.hidden = true;
    typing.append(typingDots, workStatus);
    const control = document.createElement('button');
    control.id = 'animation-playback-toggle';
    control.className = 'animation-playback-toggle';
    control.type = 'button';
    control.hidden = true;
    control.setAttribute('aria-controls', messages.id);
    document.querySelector('.main').append(control);

    function syncControl() {
      control.hidden = shouldReduceMotion() || !messages.querySelector('.reply-timeline, .pen-frame-transcript');
      const active = sequence || continuation;
      const label = active ? isPaused() ? 'Resume' : 'Pause' : 'Replay';
      const icon = active && !isPaused()
        ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
        : '<path d="M7 4.5v15L19 12z"/>';
      control.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icon}</svg><span>${label}</span>`;
      control.setAttribute('aria-label', `${label} animation`);
      control.title = `${label} animation`;
      messages.classList.toggle('is-animation-paused', isPaused());
      messages.dispatchEvent(new Event('animation-playback-state'));
    }

    function suspend() {
      if (timer) pendingDelay = Math.max(0, deadline - performance.now());
      clearTimeout(timer);
      timer = 0;
      scrollFollow.cancel();
      accentAnimations.forEach(animation => animation.pause());
    }

    function resumePending() {
      if (isPaused() || document.hidden) return;
      accentAnimations.forEach(animation => animation.play());
      if (pendingStep) schedule(pendingStep, pendingDelay);
      if (sequence || continuation) scrollFollow.followLatest();
    }

    control.addEventListener('click', () => {
      if (!sequence && !continuation) { (onReplay || play)(); return; }
      paused = !paused;
      if (paused) suspend();
      else resumePending();
      syncControl();
    });

    function setPaused(value) {
      const next = Boolean(value);
      if (externallyPaused === next) return;
      externallyPaused = next;
      if (isPaused()) suspend();
      else resumePending();
      syncControl();
    }

    function setMotionAllowed(value) {
      const next = allowMotionOverride && value === true;
      if (motionAllowed === next) return;
      motionAllowed = next;
      // Changing policy must not finish or restart a paused frame.
      syncControl();
    }

    function schedule(step, delay) {
      clearTimeout(timer);
      pendingStep = step;
      pendingDelay = delay;
      timer = 0;
      if (document.hidden || isPaused()) return;
      deadline = performance.now() + delay;
      timer = setTimeout(() => {
        timer = 0;
        pendingStep = null;
        step();
      }, delay);
    }

    // Scripted v2 turns share v1's playback clock and controls.
    function hold() {
      continuation = true;
      messages.dataset.playback = 'playing';
      scroll.classList.add('is-bubble-playback');
      syncControl();
    }

    function completeWelcome() {
      if (continuation) { scrollFollow.cancel(); return; }
      const hadSequence = Boolean(sequence);
      finish();
      if (hadSequence) onComplete?.();
    }

    const followLatest = (options) => isPaused() ? Promise.resolve(false) : scrollFollow.followLatest(options);

    function updateLayout(update) {
      if (!sequence || shouldReduceMotion()) { update(); return false; }
      const positions = sequence.units
        .filter(node => !node.closest('[hidden]'))
        .map(node => [node, node.getBoundingClientRect().top + scroll.scrollTop]);
      update();
      let shifted = false;
      positions.forEach(([node, previousTop]) => {
        if (!node.isConnected || node.closest('[hidden]')) return;
        const previous = layoutAnimations.get(node);
        if (previous) {
          previous.cancel();
          accentAnimations.delete(previous);
          layoutAnimations.delete(node);
        }
        // Document coordinates isolate layout movement from the scroll spring.
        const offset = previousTop - (node.getBoundingClientRect().top + scroll.scrollTop);
        if (Math.abs(offset) < .5) return;
        shifted = true;
        const animation = node.animate([
          { translate: `0 ${offset}px` },
          { translate: '0 0' }
        ], { duration: TIMING.layoutShift, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        layoutAnimations.set(node, animation);
        accentAnimations.add(animation);
        animation.onfinish = () => {
          accentAnimations.delete(animation);
          if (layoutAnimations.get(node) === animation) layoutAnimations.delete(node);
        };
        if (isPaused() || document.hidden) animation.pause();
      });
      return shifted;
    }

    function enter(node, { delay = 0 } = {}) {
      if (shouldReduceMotion()) return;
      const outgoing = node.matches(OUTGOING);
      const animation = node.animate([
        { opacity: 0, transform: `translateY(${BUBBLE.offsetY}px) scale(${BUBBLE.initialScale})`, transformOrigin: outgoing ? 'bottom right' : 'bottom left' },
        { opacity: 1, transform: `translateY(${BUBBLE.settleY}px) scale(${BUBBLE.settleScale})`, offset: .8, transformOrigin: outgoing ? 'bottom right' : 'bottom left' },
        { opacity: 1, transform: 'translateY(0) scale(1)', transformOrigin: outgoing ? 'bottom right' : 'bottom left' }
      ], { duration: TIMING.entrance, delay, fill: 'backwards', easing: 'cubic-bezier(.22, 1, .36, 1)' });
      accentAnimations.add(animation);
      animation.onfinish = () => accentAnimations.delete(animation);
      if (isPaused() || document.hidden) animation.pause();
    }

    function animateReaction(node, delay = 0) {
      node.hidden = false;
      if (shouldReduceMotion()) return;
      const animation = node.animate([
        { opacity: 0, transform: `translateY(${REACTION.offsetY}px) scale(${REACTION.initialScale}) rotate(${REACTION.initialTilt}deg)` },
        { opacity: 1, transform: `translateY(-2px) scale(${REACTION.overshoot}) rotate(${REACTION.overshootTilt}deg)`, offset: .46 },
        { opacity: 1, transform: `translateY(0) scale(${REACTION.settleScale}) rotate(${REACTION.settleTilt}deg)`, offset: .72 },
        { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' }
      ], { duration: TIMING.reactionEntrance, delay, fill: 'backwards', easing: 'cubic-bezier(.22, .7, .35, 1)' });
      accentAnimations.add(animation);
      animation.onfinish = () => accentAnimations.delete(animation);
      if (isPaused() || document.hidden) animation.pause();
    }

    // Dynamic user turns use the same tapback motion without taking over the
    // single scheduled step that drives their research and reply sequence.
    function react(node, { delay = TIMING.reactionDelay } = {}) {
      node.querySelectorAll('.unfurl-reaction').forEach(reaction => animateReaction(reaction, delay));
    }

    function setStatus(label = '', icon = '') {
      const showDots = label === 'Working' && icon === 'working';
      typingDots.hidden = !showDots;
      workStatus.textContent = showDots ? '' : label;
      workStatus.dataset.statusIcon = icon;
      workStatus.hidden = showDots || !label;
      if (showDots) typing.setAttribute('aria-label', 'Owl is typing');
      else typing.removeAttribute('aria-label');
    }

    function hideTyping() {
      typing.remove();
      setStatus();
    }
    function showTyping(before) {
      hideTyping();
      setStatus('Working', 'working');
      if (before) before.before(typing);
      else messages.append(typing);
    }

    function finish() {
      scrollFollow.cancel();
      clearTimeout(timer);
      timer = 0;
      pendingStep = null;
      paused = false;
      hideTyping();
      accentAnimations.forEach(animation => animation.cancel());
      accentAnimations.clear();
      layoutAnimations.clear();
      if (sequence) {
        sequence.units.forEach(node => { node.hidden = false; });
        sequence.wrappers.forEach(node => { node.hidden = false; });
        sequence.reactions.forEach(node => { node.hidden = false; });
        sequence.connectors.forEach(node => node.removeAttribute('hidden'));
      }
      sequence = null;
      continuation = false;
      delete messages.dataset.playback;
      scroll.classList.remove('is-bubble-playback');
      syncControl();
    }

    function continueSequence(delay) {
      if (!sequence) return;
      const hasNext = sequence.stage < sequence.units.length;
      // Let the last reply's slower glide finish before playback cleanup.
      const finalPause = Math.max(delay, window.OwlScrollFollow.TIMING.settle + 50);
      schedule(hasNext ? prepareNext : () => {
        finish();
        onComplete?.();
      }, hasNext ? delay : finalPause);
    }

    function revealConnectors(connectors) {
      if (!sequence) return;
      updateLayout(() => connectors.forEach(node => node.removeAttribute('hidden')));
      connectors.forEach(node => {
        if (shouldReduceMotion()) return;
        node.querySelectorAll('path').forEach(path => {
          const length = path.getTotalLength();
          const dash = `${length} ${length}`;
          const animation = path.animate([
            { strokeDasharray: dash, strokeDashoffset: length, opacity: 0 },
            { strokeDasharray: dash, strokeDashoffset: 0, opacity: 1 }
          ], { duration: TIMING.connectorEntrance, easing: 'cubic-bezier(.22, .7, .35, 1)' });
          accentAnimations.add(animation);
          animation.onfinish = () => accentAnimations.delete(animation);
        });
      });
      continueSequence(TIMING.connectorEntrance + TIMING.connectorHold);
    }

    function revealReactions(reactions, connectors) {
      if (!sequence) return;
      updateLayout(() => reactions.forEach(node => { node.hidden = false; }));
      reactions.forEach(node => animateReaction(node));
      const delay = TIMING.reactionEntrance + TIMING.reactionHold;
      if (connectors.length) schedule(() => revealConnectors(connectors), delay);
      else continueSequence(delay);
    }

    function nextReveal() {
      const first = sequence.units[sequence.stage];
      const next = sequence.units[sequence.stage + 1];
      const section = first.closest('.timeline-section');
      const paired = first.matches('.timeline-date') && next?.matches('.timeline-message') &&
        section && section === next.closest('.timeline-section');
      return { node: paired ? next : first, date: paired ? first : null, count: paired ? 2 : 1 };
    }

    function reveal() {
      if (!sequence) return;
      const { node, date, count } = nextReveal();
      const shifted = updateLayout(() => {
        hideTyping();
        if (date) date.hidden = false;
        node.hidden = false;
      });
      const delay = shifted ? TIMING.spaceBeforeEntrance : 0;
      if (date) enter(date, { delay });
      enter(node, { delay });
      sequence.stage += count;
      followLatest();
      const reactions = [...node.querySelectorAll('.unfurl-reaction')];
      const connectors = [...node.querySelectorAll('.unfurl-thread-connector')];
      if (reactions.length) schedule(() => revealReactions(reactions, connectors), TIMING.reactionDelay);
      else if (connectors.length) schedule(() => revealConnectors(connectors), TIMING.afterArrival);
      else continueSequence(TIMING.afterArrival);
    }

    function prepareNext() {
      if (!sequence) return;
      const { node, date } = nextReveal();
      const assistant = isAssistant(node);
      const shifted = updateLayout(() => {
        sequence.wrappers.forEach(wrapper => {
          if (wrapper.contains(node) || (date && wrapper.contains(date))) wrapper.hidden = false;
        });
        if (assistant) showTyping(node);
      });
      if (assistant && shifted) enter(typing, { delay: TIMING.spaceBeforeEntrance });
      const delay = sequence.stage === 0 ? TIMING.firstArrival : assistant
        ? Math.min(TIMING.typingMaximum, TIMING.typingMinimum + node.textContent.trim().length * TIMING.characterDelay)
        : node.matches(OUTGOING) ? TIMING.userArrival : TIMING.previewArrival;
      followLatest();
      schedule(reveal, delay);
    }

    function play() {
      finish();
      if (shouldReduceMotion()) return;
      const transcript = messages.querySelector('.reply-timeline, .pen-frame-transcript');
      if (!transcript) return;
      const units = [...transcript.querySelectorAll(UNITS)].filter(node =>
        !node.closest('[hidden]') && !node.parentElement.closest(UNITS));
      if (!units.length) return;
      // Groups inside a message belong to that unit, so never hide them
      // independently: revealing their parent must reveal all original content.
      const wrappers = [...transcript.querySelectorAll(WRAPPERS)].filter(node =>
        !node.closest('[hidden]') && !node.closest(UNITS));
      const reactions = units.flatMap(node => [...node.querySelectorAll('.unfurl-reaction')]).filter(node => !node.hidden);
      const connectors = units.flatMap(node => [...node.querySelectorAll('.unfurl-thread-connector')]).filter(node => !node.hasAttribute('hidden'));
      sequence = { units, wrappers, reactions, connectors, stage: 0 };
      units.forEach(node => { node.hidden = true; });
      wrappers.forEach(node => { node.hidden = true; });
      reactions.forEach(node => { node.hidden = true; });
      connectors.forEach(node => node.setAttribute('hidden', ''));
      messages.dataset.playback = 'playing';
      scroll.classList.add('is-bubble-playback');
      syncControl();
      scroll.scrollTop = 0;
      scrollFollow.resetFollowing(true);
      prepareNext();
    }

    messages.addEventListener('click', event => {
      if (event.target.closest('.unfurl-show-more')) completeWelcome();
    }, true);
    window.addEventListener('mvp-workspace-open', completeWelcome);
    window.addEventListener('animation-timeline-open', completeWelcome);
    reducedMotion.addEventListener('change', () => {
      if (shouldReduceMotion() && !continuation) completeWelcome();
      else {
        if (shouldReduceMotion() && paused) { paused = false; resumePending(); }
        syncControl();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
      else resumePending();
    });
    window.addEventListener('mvp-view-change', () => queueMicrotask(syncControl));

    return Object.freeze({ play, finish, hold, wait: schedule, enter, react, showTyping, hideTyping, setStatus, followLatest, setPaused, setMotionAllowed, getState, replyDelay: TIMING.reply });
  }
  window.MVPBubblePlayback = Object.freeze({ create });
})();
