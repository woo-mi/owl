/*
 * ANIMATION STORYBOARD — automatic, once per fresh conversation
 *    0ms   hide upcoming bubbles; show the three-dot typing indicator
 *  900ms   first bubble rises from the bottom, 24px above the composer
 *  560ms   existing messages glide upward to make room for the next bubble
 * +700ms   pause after each arrival, then type for 1300–1700ms
 *          numeric/link response chunks run the complete V5 work sequence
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
    layoutShift: 560,      // Make room while a short conversation grows upward.
    spaceBeforeEntrance: 320, // Let existing bubbles clear the arriving message.
    reactionDelay: 850,    // Let the message arrive before its reaction.
    reactionEntrance: 650, // A separate tapback-style bounce and tilt.
    reactionHold: 1500,    // Keep the settled emoji in view before continuing.
    connectorEntrance: 650, // Draw the curved thread line after its emoji.
    connectorHold: 400,    // Give the completed connector its own moment.
    reply: 2000           // Typing pause for a locally generated reply.
  });
  const BUBBLE = Object.freeze({ offsetY: 14, initialScale: .96, settleY: -1, settleScale: 1.005 });
  const REACTION = Object.freeze({ initialScale: .22, offsetY: 8, initialTilt: -14, overshoot: 1.22, overshootTilt: 8, settleScale: .94, settleTilt: -4 });
  const UNITS = '.pen-bubble, .unfurl-user-turn, .unfurl-block, .unfurl-thread-cue';
  const CHUNK_TIME = '.owl-chunk-time';
  const WORK_STEP_DURATION = 1500;
  const WORKING = Object.freeze({label:'Working', icon:'working'});
  const progressSteps = entries => Object.freeze([WORKING, ...entries.map(([label, icon]) => Object.freeze({label, icon}))]);
  const WORK_STEPS = Object.freeze({
    morning: progressSteps([
      ['Reviewing pipeline health', 'data'],
      ['Checking deal exceptions', 'search'],
      ['Reviewing app adoption', 'chart'],
      ['Summarizing the morning report', 'document']
    ]),
    revenue: progressSteps([
      ['Reviewing monthly revenue', 'chart'],
      ['Comparing regional changes', 'chart'],
      ['Checking account drivers', 'search'],
      ['Preparing the revenue summary', 'document']
    ]),
    delivery: progressSteps([
      ['Organizing the leadership app', 'app'],
      ['Outlining the HTML report', 'document'],
      ['Outlining the slide deck', 'slides'],
      ['Checking sharing requirements', 'checklist']
    ]),
    drivers: progressSteps([
      ['Reviewing large-deal changes', 'data'],
      ['Checking product mix', 'chart'],
      ['Assessing revenue impact', 'chart'],
      ['Prioritizing next actions', 'checklist']
    ]),
    values: progressSteps([
      ['Reviewing the data', 'data'],
      ['Checking the figures', 'chart'],
      ['Organizing the findings', 'checklist'],
      ['Preparing the response', 'document']
    ]),
    linked: progressSteps([
      ['Reviewing linked details', 'link'],
      ['Checking the context', 'search'],
      ['Summarizing key points', 'checklist'],
      ['Preparing the response', 'document']
    ])
  });

  function workStepsFor(content, context) {
    if (Object.prototype.hasOwnProperty.call(WORK_STEPS, context)) return WORK_STEPS[context];
    const hasLink = typeof content === 'string' ? /https?:\/\/|www\./i.test(content) : Boolean(content?.querySelector('a[href]'));
    return hasLink ? WORK_STEPS.linked : WORK_STEPS.values;
  }

  function requiresSearch(content) {
    if (!content) return false;
    if (typeof content === 'string') return /(?:^|[^a-z0-9_])\d|https?:\/\/|www\./i.test(content);
    if (content.matches('.unfurl-user-turn, .user-message')) return false;
    const copy = content.cloneNode(true);
    copy.querySelectorAll('time, .message-meta, .owl-chunk-time, .message-time, .unfurl-read, .replies-date-stamp, .date-stamp, .clean-thread-reference, .clean-thread-footer').forEach(node => node.remove());
    return Boolean(copy.querySelector('a[href]')) || requiresSearch(copy.textContent);
  }

  function create({ messages, scroll, reducedMotion }) {
    let sequence = null;
    let work = null;
    let timer = 0;
    let pendingStep = null;
    let pendingDelay = 0;
    let deadline = 0;
    const scrollFollow = window.OwlScrollFollow.create({ scroll, reducedMotion });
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

    function schedule(step, delay) {
      clearTimeout(timer);
      pendingStep = step;
      pendingDelay = delay;
      timer = 0;
      if (document.hidden) return;
      deadline = performance.now() + delay;
      timer = setTimeout(() => {
        timer = 0;
        pendingStep = null;
        step();
      }, delay);
    }

    const followLatest = options => scrollFollow.followLatest(options);

    function updateLayout(update) {
      if (reducedMotion.matches) { update(); return false; }
      const units = sequence?.units || [...messages.children].filter(node => node !== typing);
      const positions = units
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
        if (document.hidden) animation.pause();
      });
      return shifted;
    }

    function enter(node, { delay = 0, onComplete } = {}) {
      if (reducedMotion.matches) { onComplete?.(); return; }
      const outgoing = node.matches('.unfurl-user-turn, .user-message');
      const animation = node.animate([
        { opacity: 0, transform: `translateY(${BUBBLE.offsetY}px) scale(${BUBBLE.initialScale})`, transformOrigin: outgoing ? 'bottom right' : 'bottom left' },
        { opacity: 1, transform: `translateY(${BUBBLE.settleY}px) scale(${BUBBLE.settleScale})`, offset: .8, transformOrigin: outgoing ? 'bottom right' : 'bottom left' },
        { opacity: 1, transform: 'translateY(0) scale(1)', transformOrigin: outgoing ? 'bottom right' : 'bottom left' }
      ], { duration: TIMING.entrance, delay, fill: 'backwards', easing: 'cubic-bezier(.22, 1, .36, 1)' });
      accentAnimations.add(animation);
      animation.onfinish = () => {
        accentAnimations.delete(animation);
        onComplete?.();
      };
      if (document.hidden) animation.pause();
    }

    function completeChunkTimes(nodes) {
      nodes = nodes.filter(node => messages.contains(node));
      if (!nodes.length) return;
      updateLayout(() => nodes.forEach(node => window.CleanUpReplyPattern?.completeChunk(node)));
      followLatest();
    }

    function setStatus(label = '', icon = '') {
      const showDots = Boolean(label) && icon === 'working';
      typingDots.hidden = !showDots;
      workStatus.textContent = showDots ? '' : label;
      workStatus.dataset.statusIcon = icon;
      workStatus.hidden = showDots || !label;
      if (showDots) typing.setAttribute('aria-label', 'Owl is typing');
      else typing.removeAttribute('aria-label');
    }
    function hideTyping() { typing.remove(); setStatus(); }
    function showTyping(before) {
      hideTyping();
      setStatus('Working', 'working');
      if (before) before.before(typing);
      else messages.append(typing);
      return typing;
    }
    function announceWork() {
      document.body.dataset.owlWorking = String(Boolean(work));
      messages.dispatchEvent(new Event('owl-work-state'));
    }

    // One shared clock keeps context-specific stages visible for 1.5 seconds each,
    // pauses in a background tab, and clears when a conversation is finished.
    function runWork({before, content = before, context, onComplete, completeOnFinish = true, attached = false} = {}) {
      if (reducedMotion.matches) { onComplete?.(); return; }
      const fullProgress = requiresSearch(content);
      const current = {
        steps: fullProgress ? workStepsFor(content, context) : [WORKING],
        duration: fullProgress ? WORK_STEP_DURATION : TIMING.reply,
        onComplete, completeOnFinish, step:0
      };
      work = current;
      if (!attached) {
        const shifted = updateLayout(() => showTyping(before));
        if (shifted) enter(typing, {delay:TIMING.spaceBeforeEntrance});
      }
      announceWork();
      followLatest();
      function advance() {
        if (work !== current) return;
        if (current.step < current.steps.length) {
          const status = current.steps[current.step++];
          setStatus(status.label, status.icon);
          schedule(advance, current.duration);
          return;
        }
        work = null;
        hideTyping();
        announceWork();
        onComplete?.();
      }
      advance();
    }

    // User turns and local replies use the same upward layout movement as
    // the initial report, including replacing the progress row with the reply.
    function appendMessage(node, { withTyping = false } = {}) {
      let indicator;
      const shifted = updateLayout(() => {
        hideTyping();
        messages.append(node);
        if (withTyping) indicator = showTyping();
      });
      const delay = shifted ? TIMING.spaceBeforeEntrance : 0;
      enter(node, { delay, onComplete: () => completeChunkTimes([...node.querySelectorAll(CHUNK_TIME)]) });
      if (indicator) enter(indicator, { delay: delay + 120 });
    }

    function finish({ complete = true } = {}) {
      const completeWork = complete && work?.completeOnFinish ? work.onComplete : null;
      work = null;
      announceWork();
      scrollFollow.cancel();
      clearTimeout(timer);
      timer = 0;
      pendingStep = null;
      hideTyping();
      accentAnimations.forEach(animation => animation.cancel());
      accentAnimations.clear();
      layoutAnimations.clear();
      if (complete) window.CleanUpReplyPattern?.completeChunks(messages);
      if (!sequence) { completeWork?.(); return; }
      sequence.units.forEach(node => { node.hidden = false; });
      sequence.wrappers.forEach(node => { node.hidden = false; });
      sequence.reactions.forEach(node => { node.hidden = false; });
      sequence.connectors.forEach(node => node.removeAttribute('hidden'));
      sequence.references.forEach(node => { node.hidden = false; });
      sequence = null;
      delete messages.dataset.playback;
      scroll.classList.remove('is-bubble-playback');
      messages.dispatchEvent(new Event('animation-playback-state'));
      completeWork?.();
    }

    function continueSequence(delay) {
      if (!sequence) return;
      const hasNext = sequence.stage < sequence.units.length;
      const finalPause = Math.max(delay, window.OwlScrollFollow.TIMING.settle + 50);
      schedule(hasNext ? prepareNext : finish, hasNext ? delay : finalPause);
    }

    function revealConnectors(connectors) {
      if (!sequence) return;
      updateLayout(() => connectors.forEach(node => node.removeAttribute('hidden')));
      connectors.forEach(node => {
        if (reducedMotion.matches) return;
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
      reactions.forEach(node => {
        if (reducedMotion.matches) return;
        const animation = node.animate([
          { opacity: 0, transform: `translateY(${REACTION.offsetY}px) scale(${REACTION.initialScale}) rotate(${REACTION.initialTilt}deg)` },
          { opacity: 1, transform: `translateY(-2px) scale(${REACTION.overshoot}) rotate(${REACTION.overshootTilt}deg)`, offset: .46 },
          { opacity: 1, transform: `translateY(0) scale(${REACTION.settleScale}) rotate(${REACTION.settleTilt}deg)`, offset: .72 },
          { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' }
        ], { duration: TIMING.reactionEntrance, easing: 'cubic-bezier(.22, .7, .35, 1)' });
        accentAnimations.add(animation);
        animation.onfinish = () => accentAnimations.delete(animation);
      });
      const delay = TIMING.reactionEntrance + TIMING.reactionHold;
      if (connectors.length) schedule(() => revealConnectors(connectors), delay);
      else continueSequence(delay);
    }

    function reveal() {
      if (!sequence) return;
      const node = sequence.units[sequence.stage];
      const replyGroup = node.closest('[data-thread-reply-group]');
      const contextNodes = replyGroup?.querySelector(UNITS) === node
        ? [...replyGroup.querySelectorAll(':scope > .clean-new-divider, :scope > .clean-thread-reference')] : [];
      const shifted = updateLayout(() => {
        hideTyping();
        node.hidden = false;
        contextNodes.forEach(context => { context.hidden = false; });
      });
      const chunkTimes = sequence.chunkTimes.get(node) || [];
      enter(node, {
        delay: shifted ? TIMING.spaceBeforeEntrance : 0,
        onComplete: () => completeChunkTimes(chunkTimes)
      });
      contextNodes.forEach(context => enter(context, { delay: shifted ? TIMING.spaceBeforeEntrance : 0 }));
      sequence.stage += 1;
      followLatest();
      const reactions = [...node.querySelectorAll('.unfurl-reaction')];
      const connectors = [...node.querySelectorAll('.unfurl-thread-connector')];
      if (reactions.length) schedule(() => revealReactions(reactions, connectors), TIMING.reactionDelay);
      else if (connectors.length) schedule(() => revealConnectors(connectors), TIMING.afterArrival);
      else continueSequence(TIMING.afterArrival);
    }

    function prepareNext() {
      if (!sequence) return;
      const node = sequence.units[sequence.stage];
      const assistantBubble = node.matches('.pen-bubble');
      const assistant = assistantBubble || node.matches('.unfurl-block');
      let indicator;
      const shifted = updateLayout(() => {
        sequence.wrappers.forEach(wrapper => {
          if (wrapper.contains(node)) wrapper.hidden = false;
        });
        if (assistant) indicator = showTyping(node);
      });
      if (indicator && shifted) enter(indicator, { delay: TIMING.spaceBeforeEntrance });
      const delay = sequence.stage === 0 ? TIMING.firstArrival : assistantBubble
        ? Math.min(TIMING.typingMaximum, TIMING.typingMinimum + node.textContent.trim().length * TIMING.characterDelay)
        : node.matches('.unfurl-user-turn') ? TIMING.userArrival : TIMING.previewArrival;
      followLatest();
      if (sequence.workStarts.has(node)) {
        runWork({before:node, context:sequence.workStarts.get(node), onComplete:reveal, completeOnFinish:false, attached:true});
      } else schedule(reveal, delay);
    }

    function play() {
      // Reset animation state without stamping chunks that have not arrived.
      finish({ complete: false });
      const transcript = messages.querySelector('.pen-frame-transcript');
      if (reducedMotion.matches || !transcript) {
        window.CleanUpReplyPattern?.completeChunks(messages);
        return;
      }
      const units = [...transcript.querySelectorAll(UNITS)].filter(node =>
        !node.closest('[hidden]') && !node.parentElement.closest(UNITS));
      if (!units.length) {
        window.CleanUpReplyPattern?.completeChunks(messages);
        return;
      }
      const wrappers = [...transcript.querySelectorAll('.pen-bubble-group, .unfurl-thread-detail')].filter(node => !node.hidden);
      const reactions = units.flatMap(node => [...node.querySelectorAll('.unfurl-reaction')]).filter(node => !node.hidden);
      const connectors = units.flatMap(node => [...node.querySelectorAll('.unfurl-thread-connector')]).filter(node => !node.hasAttribute('hidden'));
      const references = [...transcript.querySelectorAll('.clean-thread-reference, .clean-new-divider')];
      const chunkTimes = new Map();
      transcript.querySelectorAll(CHUNK_TIME).forEach(stamp => {
        // A stamp follows the final bubble/card, either within that unit or
        // as the last child of its chunk wrapper.
        const finalUnit = [...units].reverse().find(node => node.contains(stamp) ||
          Boolean(node.compareDocumentPosition(stamp) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (!finalUnit) return;
        if (!chunkTimes.has(finalUnit)) chunkTimes.set(finalUnit, []);
        chunkTimes.get(finalUnit).push(stamp);
        stamp.hidden = true;
      });
      // Split paragraphs/cards belong to one response chunk. Run the full
      // work sequence before its first numeric/link message. Plain opening
      // messages keep typing dots, even when later messages contain numbers.
      const workStarts = new Map();
      let chunk = [];
      const addWorkStart = context => {
        const firstRelevantMessage = chunk.find(requiresSearch);
        if (firstRelevantMessage) workStarts.set(firstRelevantMessage, context);
        chunk = [];
      };
      units.forEach(node => {
        if (node.matches('.pen-bubble, .unfurl-block')) chunk.push(node);
        if (chunkTimes.has(node)) addWorkStart(chunkTimes.get(node)[0].dataset.owlChunk);
      });
      addWorkStart();
      sequence = { units, wrappers, reactions, connectors, references, chunkTimes, workStarts, stage: 0 };
      units.forEach(node => { node.hidden = true; });
      wrappers.forEach(node => { node.hidden = true; });
      reactions.forEach(node => { node.hidden = true; });
      connectors.forEach(node => node.setAttribute('hidden', ''));
      references.forEach(node => { node.hidden = true; });
      messages.dataset.playback = 'playing';
      scroll.classList.add('is-bubble-playback');
      messages.dispatchEvent(new Event('animation-playback-state'));
      scroll.scrollTop = 0;
      scrollFollow.resetFollowing(true);
      prepareNext();
    }

    messages.addEventListener('click', event => {
      if (event.target.closest('.unfurl-show-more')) finish();
    }, true);
    window.addEventListener('mvp-workspace-open', finish);
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finish(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (timer) pendingDelay = Math.max(0, deadline - performance.now());
        clearTimeout(timer);
        timer = 0;
        scrollFollow.cancel();
        accentAnimations.forEach(animation => animation.pause());
      } else {
        accentAnimations.forEach(animation => animation.play());
        if (pendingStep) schedule(pendingStep, pendingDelay);
      }
    });

    return Object.freeze({ play, finish, enter, appendMessage, runWork, setStatus, isWorking:() => Boolean(work), showTyping, hideTyping, followLatest, getScrollState: scrollFollow.getState, restoreScrollState: scrollFollow.restoreState, replyDelay: TIMING.reply });
  }
  window.MVPBubblePlayback = Object.freeze({ create });
})();
